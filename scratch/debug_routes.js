try {
  console.log('Testing Mentor model...');
  require('../server/models/Mentor');
  console.log('Mentor model OK');

  console.log('Testing mentorAuth routes...');
  require('../server/routes/mentorAuth');
  console.log('mentorAuth routes OK');

  console.log('Testing mentorProfile routes...');
  require('../server/routes/mentorProfile');
  console.log('mentorProfile routes OK');

} catch (err) {
  console.error('ERROR during require:');
  console.error(err);
  process.exit(1);
}
