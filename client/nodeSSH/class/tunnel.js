const { spawn } = require('node:child_process');
const TunnelSession = require("./tunnelSession");

const logger = (data) => {
	process.stdout.write(data);
};

module.exports = class {
	constructor(tunnel){
		this.params = new TunnelSession(tunnel).params;
		this.reconnect = Boolean(tunnel.reconnect);
		this.name = tunnel.name ?? "SSH";
		process.on("SIGINT", () => {
			if(this.cp)
				this.cp.kill();
		});

		this.#spawn();
	}

	#spawn (){
		console.log(`Spawning ${this.name} SSH...`);
		this.cp = spawn("ssh", this.params);
		this.#initEvents();
	}

	#initEvents (){
		const cp = this.cp;

		cp.stderr.setEncoding('utf8');

		cp.stderr.on('data', logger);
		cp.stdout.on('data', logger);
		
		cp.on('exit', (code) => {
			console.log(`\n${this.name} tunnel exited with code ${code ?? "KILL"}`);

			if(code !== null && this.reconnect)
			{
				this.#spawn();
			}
		});
	}
};