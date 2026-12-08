// Purpose: Define valid cadet leadership positions and map profile positions to application roles.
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
  // Keep the legacy generic leadership label valid for existing profiles.
  return cadetPositions.includes(position) || position === 'Cadet Leader';
}

// Cadets with the base position use the Cadet role; all leadership positions use Cadet Leader.
function roleForCadetPosition(position) {
  return position === 'Cadet' ? 'Cadet' : 'Cadet Leader';
}

module.exports = { cadetPositions, isValidCadetPosition, roleForCadetPosition };
