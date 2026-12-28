// Public GitHub API only; no credentials or private account data are used.
export async function fetchGitHubStats(username, fetcher = fetch) {
  if (!/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username)) throw new Error('Invalid GitHub username');
  const base = `https://api.github.com/users/${encodeURIComponent(username)}`;
  const [profileResponse, firstResponse] = await Promise.all([
    fetcher(base, {headers:{Accept:'application/vnd.github+json'}}),
    fetcher(`${base}/repos?type=owner&per_page=100&page=1`, {headers:{Accept:'application/vnd.github+json'}}),
  ]);
  if (!profileResponse.ok || !firstResponse.ok) throw new Error('GitHub statistics unavailable');
  const profile = await profileResponse.json();
  let page = await firstResponse.json();
  if (!Array.isArray(page) || !Number.isInteger(profile.public_repos) || !Number.isInteger(profile.followers)) throw new Error('Unexpected GitHub response');
  let stars = 0;
  let pageNumber = 1;
  while (true) {
    for (const repo of page) {
      if (!Number.isInteger(repo.stargazers_count) || repo.stargazers_count < 0) throw new Error('Unexpected repository data');
      stars += repo.stargazers_count;
    }
    if (page.length < 100) break;
    if (++pageNumber > 10) throw new Error('Too many repositories to summarize');
    const response = await fetcher(`${base}/repos?type=owner&per_page=100&page=${pageNumber}`, {headers:{Accept:'application/vnd.github+json'}});
    if (!response.ok) throw new Error('GitHub statistics unavailable');
    page = await response.json();
    if (!Array.isArray(page)) throw new Error('Unexpected GitHub response');
  }
  return {repositories: profile.public_repos, followers: profile.followers, stars};
}
