const bcrypt = require('bcryptjs');
const hash = bcrypt.hashSync('Dwamena1234', 10);
console.log('HASH:', hash);
console.log('VALID:', bcrypt.compareSync('Dwamena1234', hash));

