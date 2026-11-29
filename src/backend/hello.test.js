const assert = require('node:assert/strict');
const { hello } = require('./hello');

assert.equal(hello('Jasur'), 'Salom, Jasur!');
