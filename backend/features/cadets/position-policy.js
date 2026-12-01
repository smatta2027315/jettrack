const cadetPositions = [
  'Cadet',
  'Corps commander',
  'Director of Operation',
  'Inspector General',
  'Chief',
  'Operation Commander',
  'Alpha Flight Commander',
  'Alpha Flight Commander Assistant',
  'Bravo Flight Commander',
  'Bravo Flight Commander Assistant',
  'Charlie Flight Commander',
  'Charlie Flight Commander Assistant',
  'Public Affairs Supervisor',
  'Public Affairs Leader',
  'Personnel Supervisor',
  'Personnel Leader',
  'Fitness Supervisor',
  'Fitness Leader',
  'Logistics Supervisor',
  'Logistics Leader',
];

function isValidCadetPosition(position) {
  return cadetPositions.includes(position) || position === 'Cadet Leader';
}

function roleForCadetPosition(position) {
  return position === 'Cadet' ? 'Cadet' : 'Cadet Leader';
}

module.exports = { cadetPositions, isValidCadetPosition, roleForCadetPosition };
