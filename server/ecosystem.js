const path = require('path');

module.exports = {
	apps : [{
		name: "ForwardProxy",
		script: path.join(__dirname, "server.js"),
		watch: false,
		wait_ready: true,
		autorestart: true,
		max_restarts: 10,
		min_uptime: 2000,
		kill_timeout: 1000,
		restart_delay: 1000,
		listen_timeout: 5000,
		max_memory_restart: "250M",
		instances: 3,
		exec_mode: "cluster"
	}]
}