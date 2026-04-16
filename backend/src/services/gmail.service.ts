import { google } from 'googleapis';
import { logger } from '../utils/logger';

function getOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_CALLBACK_URL
  );
}

export const gmailService = {
  getAuthUrl(state: string): string {
    const client = getOAuth2Client();
    return client.generateAuthUrl({
      access_type: 'offline',
      scope: [
        'https://www.googleapis.com/auth/gmail.readonly',
        'https://www.googleapis.com/auth/gmail.send',
        'https://www.googleapis.com/auth/gmail.modify',
        'https://www.googleapis.com/auth/userinfo.email',
      ],
      state,
      prompt: 'consent',
    });
  },

  async exchangeCode(code: string): Promise<{ accessToken: string; refreshToken: string; email: string }> {
    const client = getOAuth2Client();
    const { tokens } = await client.getToken(code);
    client.setCredentials(tokens);

    const oauth2 = google.oauth2({ version: 'v2', auth: client });
    const userInfo = await oauth2.userinfo.get();

    return {
      accessToken: tokens.access_token || '',
      refreshToken: tokens.refresh_token || '',
      email: userInfo.data.email || '',
    };
  },

  async listEmails(accessToken: string, refreshToken: string, query = '', maxResults = 20): Promise<unknown[]> {
    const client = getOAuth2Client();
    client.setCredentials({ access_token: accessToken, refresh_token: refreshToken });
    const gmail = google.gmail({ version: 'v1', auth: client });

    const list = await gmail.users.messages.list({
      userId: 'me',
      q: query || 'in:inbox',
      maxResults,
    });

    if (!list.data.messages) return [];

    const messages = await Promise.all(
      list.data.messages.slice(0, 10).map(async (m) => {
        const msg = await gmail.users.messages.get({ userId: 'me', id: m.id!, format: 'metadata', metadataHeaders: ['Subject', 'From', 'Date'] });
        const headers = msg.data.payload?.headers || [];
        return {
          id: m.id,
          subject: headers.find((h) => h.name === 'Subject')?.value || '(no subject)',
          from: headers.find((h) => h.name === 'From')?.value || '',
          date: headers.find((h) => h.name === 'Date')?.value || '',
          snippet: msg.data.snippet || '',
        };
      })
    );

    return messages;
  },

  async getEmail(accessToken: string, refreshToken: string, messageId: string): Promise<unknown> {
    const client = getOAuth2Client();
    client.setCredentials({ access_token: accessToken, refresh_token: refreshToken });
    const gmail = google.gmail({ version: 'v1', auth: client });

    const msg = await gmail.users.messages.get({ userId: 'me', id: messageId, format: 'full' });
    const headers = msg.data.payload?.headers || [];

    const getBody = (payload: typeof msg.data.payload): string => {
      if (!payload) return '';
      if (payload.body?.data) return Buffer.from(payload.body.data, 'base64').toString('utf-8');
      if (payload.parts) {
        for (const part of payload.parts) {
          if (part.mimeType === 'text/plain' && part.body?.data) {
            return Buffer.from(part.body.data, 'base64').toString('utf-8');
          }
        }
      }
      return '';
    };

    return {
      id: messageId,
      subject: headers.find((h) => h.name === 'Subject')?.value || '',
      from: headers.find((h) => h.name === 'From')?.value || '',
      to: headers.find((h) => h.name === 'To')?.value || '',
      date: headers.find((h) => h.name === 'Date')?.value || '',
      body: getBody(msg.data.payload),
    };
  },

  async sendEmail(accessToken: string, refreshToken: string, to: string, subject: string, body: string): Promise<void> {
    const client = getOAuth2Client();
    client.setCredentials({ access_token: accessToken, refresh_token: refreshToken });
    const gmail = google.gmail({ version: 'v1', auth: client });

    const message = [`To: ${to}`, `Subject: ${subject}`, '', body].join('\n');
    const encoded = Buffer.from(message).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');

    await gmail.users.messages.send({ userId: 'me', requestBody: { raw: encoded } });
  },
};
