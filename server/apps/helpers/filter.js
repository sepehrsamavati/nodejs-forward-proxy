const fileReader = require('../fileReader');
const { Log } = require('../log');

let blockList = [];

const Filter = {
	tempList: {},
	dataLoaded: false,
	isBlocked: address => blockList.includes(address.toLowerCase()),
	checkAddress: function(address){
		let block = this.tempList[address] ? this.tempList[address] : this.tempList[address] = { updates: 0 };
		if(!block.added)
		{
			block.updates++;
			if(block.updates >= config.errorBlockCount && !blockList.includes(address))
			{
				blockList.push(address);
				block.added = true;
				Log(`Added '${address}' to in-memory blocklist`);
				if(config.errorBlockLength)
				{
					setTimeout(()=>{
						const addressIndex = blockList.indexOf(address);
						if(addressIndex !== -1)
						{
							blockList.splice(addressIndex, 1);
						}
					}, config.errorBlockLength);
				}
				delete this.tempList[address];
			}
		}
	},
	init: function(){
		const tempList = this.tempList;
		setInterval(()=>{
			Object.entries(tempList).forEach(block => {
				if(block[1].updates === 0)
					delete tempList[block[0]];
				else
					block[1].updates = 0;
			});
		}, config.errorBlockPeriod).unref();
	}
};

fileReader({
	filename: "blocklist",
	callback: newList => {
		blockList = newList;
		Log(`${blockList.length} blocked site(s) loaded.`);
	}
});

module.exports = Filter;