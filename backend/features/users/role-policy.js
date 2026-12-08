// Purpose: Identify the protected Super Instructor account for role-management safeguards.
const SUPER_INSTRUCTOR_EMAIL = 'matta@gmail.com';

// Compare the account email without case or surrounding-whitespace differences.
function isSuperInstructor(email) {
  return typeof email === 'string' && email.trim().toLowerCase() === SUPER_INSTRUCTOR_EMAIL;
}

module.exports = { isSuperInstructor };
