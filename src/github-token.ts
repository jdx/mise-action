import * as core from '@actions/core'

/**
 * Read the job token and remove it from the environment, so that child
 * processes (plugins, hooks, tasks) never inherit it from this input.
 */
export function takeJobToken(): string {
  const jobToken = core.getInput('github_job_token')
  delete process.env.INPUT_GITHUB_JOB_TOKEN
  return jobToken
}

/** Authenticate this action; persist a token only when explicitly requested. */
export function setupGitHubToken(jobToken = takeJobToken()): void {
  const githubToken = core.getInput('github_token')
  const actionToken = process.env.MISE_GITHUB_TOKEN || githubToken
  const persist = core.getInput('persist_github_token')
  const persistedToken = /^true$/i.test(persist)
    ? actionToken
    : !persist || /^false$/i.test(persist)
      ? ''
      : persist

  if (actionToken) {
    core.setSecret(actionToken)
    // Children inherit this, but later workflow steps do not.
    process.env.MISE_GITHUB_TOKEN = actionToken
  } else {
    core.warning(
      'No MISE_GITHUB_TOKEN provided. You may hit GitHub API rate limits when installing tools from GitHub.'
    )
  }

  // mise falls back to these for github.com. Outside it, drop a copy of the
  // server's token so this action's mise does not send it there.
  if (process.env.GITHUB_SERVER_URL !== 'https://github.com' && !actionToken) {
    const serverTokens = [
      // github_server_token may be overridden, so the job's token is separate.
      jobToken,
      core.getInput('github_server_token'),
      process.env.MISE_GITHUB_ENTERPRISE_TOKEN
    ].filter(Boolean)
    for (const name of ['GITHUB_API_TOKEN', 'GITHUB_TOKEN']) {
      if (serverTokens.includes(process.env[name])) delete process.env[name]
    }
  }

  // Outside github.com the workflow token only works on its own server, so it
  // goes in the variable mise never sends to github.com.
  const serverToken =
    process.env.MISE_GITHUB_ENTERPRISE_TOKEN ||
    core.getInput('github_server_token')
  if (serverToken) {
    core.setSecret(serverToken)
    process.env.MISE_GITHUB_ENTERPRISE_TOKEN = serverToken
    if (/^true$/i.test(persist)) {
      core.info('Persisting MISE_GITHUB_ENTERPRISE_TOKEN for subsequent steps')
      core.exportVariable('MISE_GITHUB_ENTERPRISE_TOKEN', serverToken)
    }
  }

  if (persistedToken) {
    core.setSecret(persistedToken)
    core.info('Persisting MISE_GITHUB_TOKEN for subsequent steps')
    const previousToken = process.env.MISE_GITHUB_TOKEN
    try {
      core.exportVariable('MISE_GITHUB_TOKEN', persistedToken)
    } finally {
      // exportVariable also changes this process. Keep using the action's
      // credential when a different token was supplied for later steps.
      if (previousToken === undefined) delete process.env.MISE_GITHUB_TOKEN
      else process.env.MISE_GITHUB_TOKEN = previousToken
    }
  }
}
