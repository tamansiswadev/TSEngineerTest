import type { AgentTokenView } from '@/lib/reports';
import { apiGet } from '@/lib/api';
import { TokenAdmin } from './token-admin';

export default async function TokensPage() {
  const tokens = await apiGet<AgentTokenView[]>('/admin/agent-tokens');
  return (
    <>
      <h1>Agent tokens</h1>
      <TokenAdmin initial={tokens} now={Date.now()} />
    </>
  );
}
