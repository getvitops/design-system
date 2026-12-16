import { describe, expect, it } from 'vite-plus/test';
import { listsAwaitingIds } from './campaigns.js';

describe('listsAwaitingIds', () => {
  it('counts a Google list whose slot is there but holds no group id', () => {
    const todo = listsAwaitingIds({
      provider: 'google-contacts',
      lists: {
        news: { label: 'News', googleContacts: {} },
        blog: { label: 'Blog' },
        done: { googleContacts: { group: 'contactGroups/abc' } },
      },
    });
    expect(todo.map(([key]) => key)).toEqual(['news', 'blog']);
  });

  it('counts a Microsoft 365 list whose folderId is empty', () => {
    const todo = listsAwaitingIds({
      provider: 'microsoft-365',
      lists: {
        news: { microsoft365: { folderId: '' } },
        done: { microsoft365: { folderId: 'AAMk=' } },
      },
    });
    expect(todo.map(([key]) => key)).toEqual(['news']);
  });

  it('has nothing to create for a provider whose lists live in the tool itself', () => {
    expect(listsAwaitingIds({ provider: 'sendfox', lists: { news: {} } })).toEqual([]);
  });
});
