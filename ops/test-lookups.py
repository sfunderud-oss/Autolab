"""Regression checks for first-run discovery, using only local CLI doubles."""

import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parent.parent
SERVICE_MISSING = 'ERROR: (gcloud.run.services.describe) Cannot find service [autolab]'
FAKE_CLI = r'''
import json
import os
from pathlib import Path
import sys

tool = Path(sys.argv[0]).name
args = [a for a in sys.argv[1:] if a != '--quiet' and not a.startswith('--project=')]
mode = os.environ.get('AUTOLAB_TEST_MODE', '')
with open(os.environ['AUTOLAB_TEST_CALLS'], 'a') as calls:
    calls.write(json.dumps([tool, *args]) + '\n')

if tool == 'gcloud':
    if args[:2] == ['projects', 'describe']:
        print(json.dumps({'projectId': 'autolab-517021', 'projectNumber': '123456789', 'lifecycleState': 'ACTIVE'}))
    elif args[:2] == ['services', 'list']:
        print('run.googleapis.com')
    elif 'list' in args:
        error = os.environ.get('AUTOLAB_TEST_LIST_ERROR')
        if error:
            print(error, file=sys.stderr)
            sys.exit(1)
        print(os.environ.get('AUTOLAB_TEST_INVENTORY', '[]'))
    elif args[:3] == ['run', 'services', 'describe']:
        print('ERROR: (gcloud.run.services.describe) Cannot find service [autolab]', file=sys.stderr)
        sys.exit(1)
    else:
        sys.exit('Unexpected gcloud command: ' + ' '.join(args))
elif tool == 'git':
    if args[:2] == ['remote', 'get-url']:
        print('https://github.com/sfunderud-oss/Autolab.git')
    elif args[0] == 'rev-parse':
        print('a' * 40)
    elif args[0] not in ['status', 'ls-remote']:
        sys.exit('Unexpected git command: ' + ' '.join(args))
elif tool == 'gh':
    if args[:2] == ['auth', 'status']:
        pass
    elif args == ['api', 'repos/sfunderud-oss/Autolab']:
        print(json.dumps({'full_name': 'sfunderud-oss/Autolab', 'id': 1, 'owner': {'id': 2}, 'permissions': {'admin': True}}))
    elif args[0] == 'api' and args[1].endswith('/actions/permissions'):
        print('true')
    elif args[0] == 'api' and 'workflows/playwright.yml/runs?' in args[1]:
        print(json.dumps({'workflow_runs': [{'head_sha': 'a' * 40, 'conclusion': 'success'}]}))
    elif args[:2] == ['api', '--paginate']:
        if mode == 'github_denied':
            sys.exit('gh: Resource not accessible by personal access token (HTTP 403)')
        print(json.dumps({'total_count': 0, 'variables': []}))
        if mode == 'github_variable_on_second_page':
            print(json.dumps({'variables': [{'name': 'AUTOLAB_WIF_PROVIDER', 'value': 'other-provider'}]}))
    else:
        sys.exit('Unexpected gh command: ' + ' '.join(args))
else:
    sys.exit('Unexpected tool: ' + tool)
'''

RESOURCES = (
    ('run services', '.metadata.name', 'autolab', {'metadata': {'name': 'autolab'}}),
    ('firestore databases', '.name | split("/") | last', 'autolab', {'name': 'projects/autolab-517021/databases/autolab'}),
    ('artifacts repositories', '.name | split("/") | last', 'autolab-images',
     {'name': 'projects/autolab-517021/locations/europe-west3/repositories/autolab-images'}),
    ('iam service-accounts', '.email', 'autolab-runtime@autolab-517021.iam.gserviceaccount.com',
     {'email': 'autolab-runtime@autolab-517021.iam.gserviceaccount.com'}),
    ('secrets', '.name | split("/") | last', 'autolab-teacher-hash', {'name': 'projects/123456789/secrets/autolab-teacher-hash'}),
    ('iam workload-identity-pools', '.name', 'projects/123456789/locations/global/workloadIdentityPools/autolab-github',
     {'name': 'projects/123456789/locations/global/workloadIdentityPools/autolab-github'}),
)


class InstallerLookups(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        folder = Path(directory.name)
        fake = folder / 'fake-cli'
        fake.write_text(f'#!{sys.executable}\n{FAKE_CLI}', encoding='utf-8')
        fake.chmod(0o700)
        for tool in ('gcloud', 'gh', 'git', 'curl', 'docker'):
            (folder / tool).symlink_to(fake)
        self.calls = folder / 'calls.jsonl'
        self.env = dict(os.environ, PATH=f'{folder}{os.pathsep}{os.environ["PATH"]}', AUTOLAB_TEST_CALLS=str(self.calls))

    def execute(self, args, **env):
        return subprocess.run(args, cwd=ROOT, env={**self.env, **env}, text=True, capture_output=True, timeout=20)

    def lookup(self, command, field, value, **env):
        return self.execute(
            ['bash', '-ec', 'source ops/cloud-common.sh; resource_present "$1" "$2" cloud "${@:3}"',
             'test-lookups', field, value, *command.split(), 'list'], **env
        )

    def test_empty_project_plan_does_not_describe_the_missing_service(self):
        result = self.execute(['bash', 'ops/install-cloud.sh', '--plan'])
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('Privat adresse:', result.stdout)
        calls = [json.loads(line) for line in self.calls.read_text().splitlines()]
        self.assertTrue(any(args[:4] == ['gcloud', 'run', 'services', 'list'] for args in calls))
        self.assertFalse(any(args[:4] == ['gcloud', 'run', 'services', 'describe'] for args in calls))

    def test_service_disappearing_after_a_successful_list_stops_the_plan(self):
        result = self.execute(['bash', 'ops/install-cloud.sh', '--plan'],
                              AUTOLAB_TEST_INVENTORY='[{"metadata":{"name":"autolab"}}]')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(SERVICE_MISSING, result.stderr)
        self.assertNotIn('Privat adresse:', result.stdout)

    def test_cloud_run_network_error_stops_the_plan(self):
        message = 'ERROR: (gcloud.run.services.list) There was a problem refreshing your current auth tokens: connection timed out.'
        result = self.execute(['bash', 'ops/install-cloud.sh', '--plan'], AUTOLAB_TEST_LIST_ERROR=message)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(message, result.stderr)
        self.assertNotIn('Privat adresse:', result.stdout)

    def test_inventory_uses_resource_names(self):
        for command, field, value, resource in RESOURCES:
            for inventory, expected in (([], 'false'), ([resource], 'true')):
                with self.subTest(command=command, expected=expected):
                    result = self.lookup(command, field, value, AUTOLAB_TEST_INVENTORY=json.dumps(inventory))
                    self.assertEqual(result.returncode, 0, result.stderr)
                    self.assertEqual(result.stdout.strip(), expected)

    def test_permission_connection_and_project_errors_are_propagated(self):
        for command, field, value, _ in RESOURCES:
            errors = (
                'PERMISSION_DENIED: The caller does not have permission. (HTTP 403)',
                "Unable to connect to the server: HTTPSConnectionPool(host='oauth2.googleapis.com', port=443): Max retries exceeded",
                'NOT_FOUND: Project autolab-517021 was not found. (HTTP 404)',
            )
            for error in errors:
                with self.subTest(command=command, error=error):
                    message = f'ERROR: (gcloud.{command.replace(" ", ".")}.list) {error}'
                    result = self.lookup(command, field, value, AUTOLAB_TEST_LIST_ERROR=message)
                    self.assertNotEqual(result.returncode, 0)
                    self.assertEqual(result.stderr.strip(), message)
                    self.assertEqual(result.stdout, '')

    def test_malformed_or_empty_stdout_is_not_absence(self):
        for inventory in ('', '{}', 'null', '[{}]', '[] []'):
            with self.subTest(inventory=inventory):
                result = self.lookup('run services', '.metadata.name', 'autolab', AUTOLAB_TEST_INVENTORY=inventory)
                self.assertNotEqual(result.returncode, 0)
                self.assertEqual(result.stdout, '')

    def test_github_variables_permission_error_stops_the_plan(self):
        result = self.execute(['bash', 'ops/install-cloud.sh', '--plan'], AUTOLAB_TEST_MODE='github_denied')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('HTTP 403', result.stderr)
        self.assertNotIn('Privat adresse:', result.stdout)

    def test_github_variables_are_checked_across_pages(self):
        result = self.execute(['bash', 'ops/install-cloud.sh', '--plan'],
                              AUTOLAB_TEST_MODE='github_variable_on_second_page')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('GitHub-variabelen AUTOLAB_WIF_PROVIDER peker på et annet oppsett.', result.stderr)


if __name__ == '__main__':
    unittest.main()
