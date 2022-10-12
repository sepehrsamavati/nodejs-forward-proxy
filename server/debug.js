const config = require("./cfg");
const { ErrorLog, Log } = require("./log");

const Debugger = {
	period: 0.5 * 60 * 1000,
	connections: [], // push here every ~1 second
	startJob: function(server) {
		if(!config.debug)
			return;

		setInterval(()=>{
			server.getConnections((err, count) => {
				if(err)
					return ErrorLog("Debug Job", err);
				this.connections.push(count);
			});
		}, 1000).unref(); /* Every second */

		setInterval(()=>{
			const array = this.connections;
			const min = Math.min(...array);
			const max = Math.max(...array);
			const average = array.length ? array.reduce(function(a, b) {return a+b}) / array.length  : -1;
			this.connections = [];
			Log(`DEBUG | (Connections) Average: ${Math.round(average)} / Min: ${min} / Max: ${max}`);
		}, this.period).unref();

		Log("Debug Started...");
	}
};

module.exports = Debugger;