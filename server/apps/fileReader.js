const fs = require('fs');
const path = require('path');
const { ErrorLog } = require('./log');

module.exports = ({
	filename = "blocklist",
	callback = () => {}
}) => {
	fs.readFile(path.join(__dirname, '..', "data", filename), (err, data)=>{
		let parsedLines = [];
		if(err)
		{
			ErrorLog(`FS read '${filename}'`, err);
		}
		else
		{
			parsedLines = data?.toString()?.split('\n').map(line => line.trim()).filter(text => text.length);
		}
		callback(parsedLines);
	});
};