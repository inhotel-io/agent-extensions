import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchWidgetSettings } from '../src/lib/branding.ts';

const metadataUri = 'https://www.inhotel.io/agents/extensions/inhotel-metadata';
const cardUrl = 'https://example.com/.well-known/agent-card.json';

function widgetResponse(metadata, cardName) {
  return Response.json({ data: {
    assistant_name: 'Legacy assistant name',
    card: {
      ...(cardName ? { name: cardName } : {}),
      url: 'https://example.com/a2a/',
      capabilities: { extensions: [{ uri: metadataUri, params: metadata }] },
      skills: [{ id: 'guest-directory' }],
    },
  } });
}

test('widget settings carry the deployed agent identity and title-bar metadata', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(new URL(url).searchParams.get('agent_card_url'), cardUrl);
    assert.equal(options.cache, 'no-store');
    return widgetResponse({
      displayName: 'Lisa', entityType: 'assistant', role: 'Guest Relations Assistant',
      organization: { name: 'La Croix' },
    }, 'Lisa – Guest Relations');
  });
  const { branding, chatBaseUrl, skills } = await fetchWidgetSettings(cardUrl);
  assert.equal(branding.name, 'Lisa');
  assert.equal(branding.role, 'Guest Relations Assistant');
  assert.equal(branding.organization_name, 'La Croix');
  assert.equal(branding.entity_type, 'assistant');
  assert.equal(branding.agent_card_name, 'Lisa – Guest Relations');
  assert.equal(chatBaseUrl, 'https://example.com/a2a');
  assert.deepEqual(skills, ['guest-directory']);
});

test('display name falls back to the agent card name and then Concierge', async (t) => {
  const responses = [widgetResponse({}, 'Assistant card'), widgetResponse({}, null)];
  t.mock.method(globalThis, 'fetch', async () => responses.shift());
  const first = await fetchWidgetSettings(cardUrl);
  const second = await fetchWidgetSettings(cardUrl);
  assert.equal(first.branding.name, 'Assistant card');
  assert.equal(first.branding.agent_card_name, 'Assistant card');
  assert.equal(first.branding.role, null);
  assert.equal(first.branding.organization_name, null);
  assert.equal(second.branding.name, 'Concierge');
  assert.equal(second.branding.agent_card_name, null);
});
