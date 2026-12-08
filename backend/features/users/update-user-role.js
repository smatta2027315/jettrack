// Purpose: Allow instructors to assign approved roles while protecting the reserved instructor account.
const express = require('express');
const router = express.Router();
const db = require('../../models');
const { isSuperInstructor } = require('./role-policy');

const allowedRoles = ['Cadet', 'Cadet Leader', 'Instructor'];

// Change a user's role transactionally and activate newly assigned pending accounts.
router.patch('/:userID/role', async (req, res) => {
  if (req.user.role !== 'Instructor') {
    return res.status(403).json({ error: 'Forbidden: Only instructors can assign roles' });
  }

  const userID = Number(req.params.userID);
  if (!Number.isSafeInteger(userID) || userID < 1) {
    return res.status(400).json({ error: 'A valid user ID is required' });
  }

  const { role } = req.body;
  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ error: 'Role must be Cadet, Cadet Leader, or Instructor' });
  }

  try {
    const outcome = await db.sequelize.transaction(async (transaction) => {
      const account = await db.user.findByPk(userID, { transaction });
      if (!account) return null;
      if (isSuperInstructor(account.email) && role !== 'Instructor') {
        return { error: 'role-locked' };
      }

      const updates = { role, roleApprovedBy: req.user.id };
      if (!account.role && account.accountStatus === 'pending') {
        updates.accountStatus = 'active';
      }

      await account.update(updates, { transaction });

      if (role === 'Cadet') {
        await db.cadet.update(
          { position: 'Cadet' },
          { where: { userID }, transaction }
        );
      }

      return db.user.findByPk(userID, {
        attributes: ['userID', 'email', 'first_name', 'last_name', 'role', 'accountStatus'],
        transaction
      });
    });

    if (!outcome) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (outcome.error === 'role-locked') {
      return res.status(403).json({ error: 'The Super Instructor account is permanently assigned the Instructor role' });
    }

    return res.json({ user: outcome });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
