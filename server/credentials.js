'use strict';

const { createHash, randomBytes, scrypt, scryptSync, timingSafeEqual } = require('node:crypto');
const derive = require('node:util').promisify(scrypt);

const digest = value => createHash('sha256').update(value).digest('hex');
const freshToken = () => randomBytes(32).toString('base64url');

function invitation() {
  return randomBytes(16).toString('hex').toUpperCase().match(/.{4}/g).join('-');
}

function invitationKey(value) {
  if (typeof value !== 'string' || value.length > 70) return null;
  const code = value.replace(/[\s-]/g, '').toUpperCase();
  return /^[0-9A-F]{32}$/.test(code) ? digest(code) : null;
}

const validTeacherHash = value => typeof value === 'string' && /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(value);
const validStudentPin = value => typeof value === 'string' && value.length >= 10 && value.length <= 80 && value === value.trim();

async function studentPinHash(pin, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + (await derive(pin, salt, 64)).toString('hex');
}

async function matchesStudentPin(pin, hash) {
  return validTeacherHash(hash) && timingSafeEqual(Buffer.from(await studentPinHash(pin, hash.slice(0, 32))), Buffer.from(hash));
}

function teacherHash(key, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + scryptSync(key, salt, 64).toString('hex');
}

function matchesTeacher(key, expected) {
  if (typeof key !== 'string' || key.length < 32 || key.length > 80 || !validTeacherHash(expected)) return false;
  const salt = expected.split(':')[0];
  return timingSafeEqual(Buffer.from(teacherHash(key, salt)), Buffer.from(expected));
}

if (require.main === module) {
  const key = freshToken();
  process.stdout.write('Lærerkode (lagres i passordbehandler)\n' + key
    + '\n\nAUTOLAB_TEACHER_HASH (lagres i Secret Manager)\n' + teacherHash(key) + '\n');
}

module.exports = { digest, freshToken, invitation, invitationKey, validTeacherHash, teacherHash, matchesTeacher,
  validStudentPin, studentPinHash, matchesStudentPin };
