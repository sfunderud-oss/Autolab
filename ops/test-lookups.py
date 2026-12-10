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
launch = mode.startswith('launch_')
central = mode.startswith('central_')
origin = 'https://autolab-804438723447.europe-west3.run.app'
test_project = 'autolab-synthetic-001'
test_origin = 'https://autolab-test-123456789.europe-west3.run.app'
sha = 'a' * 40
with open(os.environ['AUTOLAB_TEST_CALLS'], 'a') as calls:
    calls.write(json.dumps([tool, *args]) + '\n')

if tool == 'gcloud':
    if args[:2] == ['projects', 'describe']:
        print(json.dumps({'projectId': test_project if central else 'autolab-517021',
                          'projectNumber': '123456789', 'lifecycleState': 'ACTIVE'}))
    elif args[:2] == ['services', 'list']:
        print('run.googleapis.com')
    elif 'list' in args:
        error = os.environ.get('AUTOLAB_TEST_LIST_ERROR')
        if error:
            print(error, file=sys.stderr)
            sys.exit(1)
        print(os.environ.get('AUTOLAB_TEST_INVENTORY', '[]'))
    elif args[:3] == ['run', 'services', 'describe']:
        if not (launch or central):
            sys.exit('ERROR: (gcloud.run.services.describe) Cannot find service [autolab]')
        print(json.dumps({'metadata': {'labels': {'managed-by': 'autolab'}},
                          'status': {'url': test_origin if central else origin,
                                     'traffic': [{'percent': 100, 'revisionName': 'autolab-gh-123-1'}]}}))
    elif args[:3] == ['run', 'services', 'get-iam-policy']:
        if mode == 'iam_denied':
            sys.exit('ERROR: (gcloud.run.services.get-iam-policy) PERMISSION_DENIED: Permission run.services.getIamPolicy denied')
        policy = {'bindings': [{'members': ['allUsers'], 'role': 'roles/run.invoker'}]} if launch or mode == 'central_public' else {}
        print(os.environ.get('AUTOLAB_TEST_IAM', json.dumps(policy)))
    elif args[:3] == ['run', 'revisions', 'describe'] and central:
        env = [{'name': key, 'value': value} for key, value in {
            'AUTOLAB_ENV': 'PROD' if mode == 'central_prod' else 'TEST',
            'AUTOLAB_PROJECT_ID': test_project, 'AUTOLAB_ORIGIN': test_origin,
            'AUTOLAB_SHEET_ID': 'S' * 40,
        }.items()]
        print(json.dumps({'spec': {'containers': [{'env': env}]}}))
    elif args[:3] == ['run', 'revisions', 'describe'] and launch:
        env = [{'name': key, 'value': value} for key, value in {
            'AUTOLAB_ENV': 'LOCAL', 'AUTOLAB_AUDIENCE': 'all', 'AUTOLAB_VERSION': '0.12.30',
            'AUTOLAB_ORIGIN': origin, 'AUTOLAB_PROJECT_ID': 'autolab-517021', 'AUTOLAB_DATABASE_ID': 'autolab',
            'AUTOLAB_SOURCE_SHA': 'b' * 40 if mode == 'launch_stale' else sha,
        }.items()]
        env.append({'name': 'AUTOLAB_TEACHER_HASH',
                    'valueFrom': {'secretKeyRef': {'name': 'autolab-teacher-hash', 'key': '1'}}})
        if mode == 'launch_admin':
            env.append({'name': 'AUTOLAB_ADMIN_HASH',
                        'valueFrom': {'secretKeyRef': {'name': 'autolab-admin-hash', 'key': '1'}}})
        print(json.dumps({'spec': {'serviceAccountName': 'autolab-runtime@autolab-517021.iam.gserviceaccount.com',
                                  'containers': [{'env': env}]}}))
    else:
        sys.exit('Unexpected gcloud command: ' + ' '.join(args))
elif tool == 'git':
    if args[:2] == ['remote', 'get-url']:
        print('https://github.com/sfunderud-oss/Autolab.git')
    elif args[0] == 'rev-parse':
        print(sha)
    elif args[0] == 'ls-remote' and launch:
        print(sha + '\trefs/heads/autolab-release')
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
        print(json.dumps({'workflow_runs': [{'id': 123, 'head_sha': sha, 'conclusion': 'success'}]}))
    elif launch and args[:2] == ['api', 'repos/sfunderud-oss/Autolab/branches/autolab-release']:
        print('true')
    elif launch and args[:2] == ['api', 'repos/sfunderud-oss/Autolab/actions/runs/123/jobs']:
        print(json.dumps({'jobs': [{'name': 'browser-tests', 'conclusion': 'success'},
                                  {'name': 'cloud-run', 'conclusion': 'success' if mode != 'launch_skipped' else 'skipped'}]}))
    elif args[:2] == ['api', '--paginate']:
        if mode == 'github_denied':
            sys.exit('gh: Resource not accessible by personal access token (HTTP 403)')
        print(json.dumps({'total_count': 0, 'variables': []}))
        if mode == 'github_variable_on_second_page':
            print(json.dumps({'variables': [{'name': 'AUTOLAB_WIF_PROVIDER', 'value': 'other-provider'}]}))
    else:
        sys.exit('Unexpected gh command: ' + ' '.join(args))
elif tool == 'curl' and launch:
    route = args[-1].removeprefix(origin + '/Autolab/')
    if route == '':
        print('<footer>AutoLab 0.12.30 · Oppdatert <time>10.12.2026</time></footer>')
    elif route == 'api/teacher/session':
        print('401')
    elif route.startswith('api/'):
        print('404')
    else:
        print('200')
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
    ('scheduler jobs', '.name | split("/") | last', 'autolab-pilot-export',
     {'name': 'projects/autolab-517021/locations/europe-west3/jobs/autolab-pilot-export'}),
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
        self.assertIn('Adresse:', result.stdout)
        calls = [json.loads(line) for line in self.calls.read_text().splitlines()]
        self.assertTrue(any(args[:4] == ['gcloud', 'run', 'services', 'list'] for args in calls))
        self.assertFalse(any(args[:4] == ['gcloud', 'run', 'services', 'describe'] for args in calls))

    def test_service_disappearing_after_a_successful_list_stops_the_plan(self):
        result = self.execute(['bash', 'ops/install-cloud.sh', '--plan'],
                              AUTOLAB_TEST_INVENTORY='[{"metadata":{"name":"autolab"}}]')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(SERVICE_MISSING, result.stderr)
        self.assertNotIn('Adresse:', result.stdout)

    def test_cloud_run_network_error_stops_the_plan(self):
        message = 'ERROR: (gcloud.run.services.list) There was a problem refreshing your current auth tokens: connection timed out.'
        result = self.execute(['bash', 'ops/install-cloud.sh', '--plan'], AUTOLAB_TEST_LIST_ERROR=message)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(message, result.stderr)
        self.assertNotIn('Adresse:', result.stdout)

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
        self.assertNotIn('Adresse:', result.stdout)

    def test_github_variables_are_checked_across_pages(self):
        result = self.execute(['bash', 'ops/install-cloud.sh', '--plan'],
                              AUTOLAB_TEST_MODE='github_variable_on_second_page')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('GitHub-variabelen AUTOLAB_WIF_PROVIDER peker på et annet oppsett.', result.stderr)

    def access(self, annotation=None, **env):
        spec = {'metadata': {'annotations': {}}}
        if annotation is not None:
            spec['metadata']['annotations']['run.googleapis.com/invoker-iam-disabled'] = annotation
        return self.execute(['bash', '-ec', 'source ops/cloud-common.sh; service_access "$1"',
                             'test-access', json.dumps(spec)], **env)

    def test_cloud_access_accepts_private_and_unconditional_public_service_invoker(self):
        private_binding = {'role': 'roles/run.developer', 'members': ['serviceAccount:autolab-github@example.iam.gserviceaccount.com']}
        public_binding = {'role': 'roles/run.invoker', 'members': ['allUsers']}
        for bindings, expected in (([private_binding], 'private'), ([private_binding, public_binding], 'public')):
            with self.subTest(expected=expected):
                result = self.access(AUTOLAB_TEST_IAM=json.dumps({'bindings': bindings}))
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(result.stdout.strip(), expected)

    def test_cloud_access_rejects_unexpected_public_grants(self):
        for binding in (
            {'role': 'roles/editor', 'members': ['allUsers']},
            {'role': 'roles/run.invoker', 'members': ['allAuthenticatedUsers']},
            {'role': 'roles/run.invoker', 'members': ['allUsers'], 'condition': {'title': 'unapproved'}},
        ):
            with self.subTest(binding=binding):
                result = self.access(AUTOLAB_TEST_IAM=json.dumps({'bindings': [binding]}))
                self.assertNotEqual(result.returncode, 0)
                self.assertEqual(result.stdout, '')

    def test_cloud_access_rejects_disabled_iam_check_and_real_lookup_errors(self):
        self.assertNotEqual(self.access(annotation='true').returncode, 0)
        result = self.access(AUTOLAB_TEST_MODE='iam_denied')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('PERMISSION_DENIED', result.stderr)
        self.assertEqual(result.stdout, '')

    def test_opening_rechecks_an_existing_public_release_without_writing_iam(self):
        result = self.execute(['bash', 'ops/open-cloud.sh'], AUTOLAB_TEST_MODE='launch_ready')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('Offentlig AutoLab 0.12.30', result.stdout)
        calls = [json.loads(line) for line in self.calls.read_text().splitlines()]
        self.assertTrue(any(args[0] == 'curl' and args[-1].endswith('/systemer.html') for args in calls))
        self.assertFalse(any('add-iam-policy-binding' in args for args in calls))

    def test_administrator_code_setup_preserves_existing_active_secret(self):
        result = self.execute(['bash', 'ops/admin-key.sh'], AUTOLAB_TEST_MODE='launch_admin')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('Administratorhemmeligheten er allerede koblet', result.stdout)
        calls = [json.loads(line) for line in self.calls.read_text().splitlines()]
        self.assertFalse(any(args[:2] == ['gcloud', 'secrets'] or args[1:3] == ['run', 'deploy'] for args in calls))

    def test_cloud_pilot_rejects_production_before_contacting_google(self):
        result = self.execute(['bash', 'ops/test-central.sh', 'autolab-517021', 'S' * 40])
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('Produksjonsprosjektet er sperret', result.stderr)
        self.assertFalse(self.calls.exists())

    def test_cloud_pilot_rejects_wrong_mode_sheet_and_public_access_before_login(self):
        for mode, sheet, message in (
            ('central_prod', 'S' * 40, 'peker ikke til'),
            ('central_wrong_sheet', 'X' * 40, 'peker ikke til'),
            ('central_public', 'S' * 40, 'offentlig eller generell Google-tilgang'),
        ):
            with self.subTest(mode=mode):
                result = self.execute(['bash', 'ops/test-central.sh', 'autolab-synthetic-001', sheet],
                                      AUTOLAB_TEST_MODE=mode)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn(message, result.stderr)
        calls = [json.loads(line) for line in self.calls.read_text().splitlines()]
        self.assertFalse(any(args[0] == 'curl' or args[1:3] == ['auth', 'print-identity-token'] for args in calls))

    def test_opening_requires_deployed_sha_and_a_cloud_job_that_ran(self):
        for mode, message in (('launch_stale', 'ikke aktiv på Cloud Run'), ('launch_skipped', 'må være fullført')):
            with self.subTest(mode=mode):
                result = self.execute(['bash', 'ops/open-cloud.sh'], AUTOLAB_TEST_MODE=mode)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn(message, result.stderr)
        calls = [json.loads(line) for line in self.calls.read_text().splitlines()]
        self.assertFalse(any(args[0] == 'curl' or 'add-iam-policy-binding' in args for args in calls))

    def test_activation_rejects_a_shared_test_and_production_sheet_before_contacting_cloud(self):
        result = self.execute(['bash', 'ops/start-pilot.sh', 'P' * 40, 'P' * 40])
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('separat syntetisk kontrollark', result.stderr)
        self.assertFalse(self.calls.exists())

    def test_export_wait_survives_delayed_dispatch_and_requires_fresh_matching_revision(self):
        check = r'''
          source ops/cloud-common.sh
          response=$(mktemp)
          trap 'rm -f -- "$response"' EXIT
          cloud() { printf 'syntetisk-token\n'; }
          sleep() { elapsed=$((elapsed + $1)); SECONDS=$elapsed; }
          curl() {
            while [[ $1 != -o ]]; do shift; done
            local revision=previous timestamp=2000
            if (( elapsed < 140 )); then printf 404; return; fi
            if (( elapsed >= 200 )); then revision=expected; timestamp=999; fi
            if (( elapsed >= 320 )) && [[ $mode != timeout ]]; then timestamp=2000; fi
            printf '{"fields":{"revision":{"stringValue":"%s"},"lastSuccess":{"integerValue":"%s"}}}' \
              "$revision" "$timestamp" > "$2"
            printf 200
          }
          mode=$1
          elapsed=0 SECONDS=0
          outcome=0
          wait_export_marker preflight expected 1000 "$response" || outcome=$?
          printf '%s %s\n' "$outcome" "$elapsed"
        '''
        delayed = self.execute(['bash', '-ec', check, 'wait-export', 'delayed'])
        self.assertEqual(delayed.returncode, 0, delayed.stderr)
        self.assertEqual(delayed.stdout.strip(), '0 320')
        result = self.execute(['bash', '-ec', check, 'wait-export', 'timeout'])
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.strip(), '1 420')

    def test_activation_rejects_unverified_release_before_modifying_cloud(self):
        for mode, message in (('launch_stale', 'ikke aktiv på Cloud Run'), ('launch_skipped', 'må være fullført')):
            with self.subTest(mode=mode):
                result = self.execute(['bash', 'ops/start-pilot.sh', 'P' * 40, 'S' * 40], AUTOLAB_TEST_MODE=mode)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn(message, result.stderr)
        commands = [json.loads(line) for line in self.calls.read_text().splitlines()]
        allowed = (['run', 'services', 'describe'], ['run', 'services', 'get-iam-policy'], ['run', 'revisions', 'describe'])
        self.assertTrue(all(args[1:4] in allowed for args in commands if args[0] == 'gcloud'))

    def image_status(self, ready, **status):
        image = 'europe-west3-docker.pkg.dev/autolab-517021/autolab-images/autolab@sha256:' + 'a' * 64
        spec = {'status': {'conditions': [{'type': 'Ready', 'status': ready}], **status},
                'spec': {'containers': [{'image': image}]}}
        return self.execute(['bash', '-ec', 'source ops/cloud-common.sh; revision_has_image "$1" "$2"',
                             'test-image', json.dumps(spec), image])

    def runtime_image(self, media_type, manifests=None):
        image = 'europe-west3-docker.pkg.dev/autolab-517021/autolab-images/autolab@sha256:' + 'a' * 64
        manifest = {'schemaVersion': 2, 'mediaType': media_type}
        if manifests is not None:
            manifest['manifests'] = manifests
        return self.execute(['bash', '-ec', 'source ops/cloud-common.sh; registry_runtime_image "$1" "$2"',
                             'test-manifest', image, json.dumps(manifest)])

    def test_registry_uses_platform_manifest_from_index_with_attestation(self):
        descriptors = [
            {'digest': 'sha256:' + 'b' * 64, 'platform': {'architecture': 'amd64', 'os': 'linux'}},
            {'digest': 'sha256:' + 'c' * 64, 'platform': {'architecture': 'arm64', 'os': 'linux'}},
            {'digest': 'sha256:' + 'd' * 64, 'platform': {'architecture': 'unknown', 'os': 'unknown'},
             'annotations': {'vnd.docker.reference.type': 'attestation-manifest'}},
        ]
        result = self.runtime_image('application/vnd.oci.image.index.v1+json', descriptors)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue(result.stdout.strip().endswith('@sha256:' + 'b' * 64))

    def test_registry_uses_single_image_and_rejects_unknown_or_ambiguous_index(self):
        single = self.runtime_image('application/vnd.docker.distribution.manifest.v2+json')
        self.assertEqual(single.returncode, 0, single.stderr)
        self.assertTrue(single.stdout.strip().endswith('@sha256:' + 'a' * 64))
        candidate = {'digest': 'sha256:' + 'b' * 64, 'platform': {'architecture': 'amd64', 'os': 'linux'}}
        for descriptors in ([], [candidate, candidate], [{**candidate, 'digest': 'not-a-digest'}]):
            with self.subTest(descriptors=descriptors):
                result = self.runtime_image('application/vnd.oci.image.index.v1+json', descriptors)
                self.assertNotEqual(result.returncode, 0)

    def test_revision_requires_cloud_run_resolved_image_and_accepts_reported_formats(self):
        digest = 'sha256:' + 'a' * 64
        for status in (
            {'imageDigest': digest},
            {'containerStatuses': [{'imageDigest': 'europe-west3-docker.pkg.dev/autolab-517021/autolab-images/autolab@' + digest}]},
        ):
            with self.subTest(status=status):
                result = self.image_status('True', **status)
                self.assertEqual(result.returncode, 0, result.stderr)

    def test_revision_rejects_missing_or_wrong_resolved_digest_and_unready_image(self):
        digest = 'sha256:' + 'a' * 64
        wrong = 'sha256:' + 'b' * 64
        for ready, status in (
            ('True', {}),
            ('True', {'imageDigest': wrong}),
            ('True', {'imageDigest': digest, 'containerStatuses': [{'imageDigest': wrong}]}),
            ('False', {'imageDigest': digest}),
        ):
            with self.subTest(ready=ready, status=status):
                self.assertNotEqual(self.image_status(ready, **status).returncode, 0)


if __name__ == '__main__':
    unittest.main()
