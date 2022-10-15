const fs = require('fs');
const path = require('path');
const { Log } = require('./log');

let blockList = [];

const Filter = {
	tempList: {},
	dataLoaded: false,
	dataReadyEvent: [],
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
							this.dataUpdated();
						}
					}, config.errorBlockLength);
				}
				delete this.tempList[address];
				this.dataUpdated();
			}
		}
	},
	readCallback: function(){
		this.dataLoaded = true;
		this.dataUpdated();
	},
	dataUpdated: function(){
		this.dataReadyEvent.forEach(trigger => trigger(blockList));
	},
	getListOnUpdate: function(callback){
		this.dataReadyEvent.push(callback);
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

fs.readFile(path.join(__dirname, '..', "data", "blocklist"), (err, data)=>{
	if(err)
	{
		ErrorLog("FS read blocklist", err);
	}
	else
	{
		const blockedDestinations = data?.toString()?.split('\n').map(line => line.trim()).filter(address => address.length);
		if(Array.isArray(blockedDestinations))
		{
			blockList = blockedDestinations;
			Log(`${blockList.length} blocked site(s) loaded.`);
		}
	}
	Filter.readCallback();
});

module.exports = Filter;