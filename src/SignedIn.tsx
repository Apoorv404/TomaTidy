import { useMemo } from 'react'
import { App } from './App'
import { cloudWorkspace } from './firestore'
import type { Account } from './workspace'

export default function SignedIn({ account }: { account: Account }) {
  const store = useMemo(() => cloudWorkspace(account.id), [account.id])
  return <App store={store} account={account} />
}
