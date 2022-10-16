const fileReader = require('../fileReader');
const { Log } = require('../log');

let authList = [];

const BasicAuth = {
	checkAuth: userPass => authList.includes(userPass)
};

fileReader({
	filename: "basicAuth",
	callback: newList => {
		authList = newList;
		Log(`${authList.length} user(s) loaded.`);
	}
});

module.exports = BasicAuth;