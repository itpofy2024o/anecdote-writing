module.exports = {
  apps: [
    {
      name: "frontend",
      cwd: "/root/anecdote/frontend",
      script: "npm",
      args: "start",
    },
    {
      name: "story-backend",
      cwd: "/root/anecdote/story-backend",
      script: "node dist/server.js",
    }
  ]
};

