
const s = 'He go to school every day.';

const match = s.match(
  /^(\s*)(he|she|it)(\s+)go(\s+.*[.!?]?)$/i
);

if (match) {
  const corrected =
    match[1] + match[2] + match[3] + 'goes' + match[4];

  console.log('MATCH FOUND');
  console.log('Corrected:', corrected);
} else {
  console.log('NO MATCH');
}
