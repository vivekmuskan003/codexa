import axios from 'axios';
import { logger } from '../utils/logger';

const GITHUB_API = 'https://api.github.com';

export const githubService = {
  getAuthUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: process.env.GITHUB_CLIENT_ID || '',
      redirect_uri: process.env.GITHUB_CALLBACK_URL || '',
      scope: 'repo read:user user:email',
      state,
    });
    return `https://github.com/login/oauth/authorize?${params}`;
  },

  async exchangeCode(code: string): Promise<{ accessToken: string; username: string; email: string }> {
    const res = await axios.post('https://github.com/login/oauth/access_token', {
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
    }, { headers: { Accept: 'application/json' } });

    const accessToken = res.data.access_token;
    const userRes = await axios.get(`${GITHUB_API}/user`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    return {
      accessToken,
      username: userRes.data.login,
      email: userRes.data.email || '',
    };
  },

  async getRepos(accessToken: string): Promise<Array<{ name: string; full_name: string; description: string; language: string; stargazers_count: number; updated_at: string; private: boolean; html_url: string }>> {
    const res = await axios.get(`${GITHUB_API}/user/repos?sort=updated&per_page=50`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return res.data;
  },

  async getRepoContents(accessToken: string, owner: string, repo: string, path = ''): Promise<unknown[]> {
    const res = await axios.get(`${GITHUB_API}/repos/${owner}/${repo}/contents/${path}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return Array.isArray(res.data) ? res.data : [res.data];
  },

  async getFileContent(accessToken: string, owner: string, repo: string, path: string): Promise<string> {
    const res = await axios.get(`${GITHUB_API}/repos/${owner}/${repo}/contents/${path}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return Buffer.from(res.data.content, 'base64').toString('utf-8');
  },

  async getIssues(accessToken: string, owner: string, repo: string): Promise<unknown[]> {
    const res = await axios.get(`${GITHUB_API}/repos/${owner}/${repo}/issues?state=open&per_page=20`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return res.data;
  },

  async getPullRequests(accessToken: string, owner: string, repo: string): Promise<unknown[]> {
    const res = await axios.get(`${GITHUB_API}/repos/${owner}/${repo}/pulls?state=open&per_page=20`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return res.data;
  },

  async createIssue(accessToken: string, owner: string, repo: string, title: string, body: string): Promise<unknown> {
    const res = await axios.post(`${GITHUB_API}/repos/${owner}/${repo}/issues`, { title, body }, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return res.data;
  },

  async searchCode(accessToken: string, query: string): Promise<unknown[]> {
    const res = await axios.get(`${GITHUB_API}/search/code?q=${encodeURIComponent(query)}&per_page=10`, {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/vnd.github.v3+json' },
    });
    return res.data.items || [];
  },
};
