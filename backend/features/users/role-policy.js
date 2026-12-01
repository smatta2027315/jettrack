const SUPER_INSTRUCTOR_EMAIL = 'matta@gmail.com';

function isSuperInstructor(email) {
  return typeof email === 'string' && email.trim().toLowerCase() === SUPER_INSTRUCTOR_EMAIL;
}

module.exports = { isSuperInstructor };
