import { useEffect, useState } from 'react'
import { createInvite, listInvites, revokeInvite } from '../api.js'

// Admin page (ADM-2). For now: invite links (INV-1, INV-3).
export function AdminPage() {
  const [invites, setInvites] = useState(null)
  const [newInvite, setNewInvite] = useState(null) // the one just created, with its URL
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    listInvites()
      .then(setInvites)
      .catch((err) => setError(err.message))
  }, [])

  async function handleCreate() {
    setError(null)
    setCopied(false)
    try {
      const invite = await createInvite()
      setNewInvite(invite)
      setInvites((current) => [invite, ...current])
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleCopy() {
    // The Clipboard API works on localhost and HTTPS pages.
    await navigator.clipboard.writeText(newInvite.url)
    setCopied(true)
  }

  async function handleRevoke(invite) {
    if (!confirm('Revoke this invite? The link will stop working.')) return
    try {
      const revoked = await revokeInvite(invite.id)
      setInvites((current) => current.map((i) => (i.id === invite.id ? { ...i, ...revoked } : i)))
      if (newInvite?.id === invite.id) setNewInvite(null)
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <>
      <h2>Admin · Invites</h2>

      <div className="toolbar">
        <button onClick={handleCreate}>Create invite link</button>
        {error && <p className="error">{error}</p>}
      </div>

      {newInvite && (
        <div className="notice">
          <p>
            <strong>Copy this link now.</strong> For security it's stored only in scrambled form, so it can't be shown
            again. It works for one registration and expires {new Date(newInvite.expiresAt).toLocaleString()}.
          </p>
          <div className="copy-row">
            <input readOnly value={newInvite.url} onFocus={(e) => e.target.select()} />
            <button onClick={handleCopy}>{copied ? 'Copied ✓' : 'Copy'}</button>
          </div>
        </div>
      )}

      {invites === null && !error && <p>Loading…</p>}
      {invites?.length === 0 && <p>No invites yet.</p>}
      {invites?.length > 0 && (
        <table className="invites">
          <thead>
            <tr>
              <th>Status</th>
              <th>Created</th>
              <th>Expires</th>
              <th>Created by</th>
              <th>Used by</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {invites.map((invite) => (
              <tr key={invite.id}>
                <td>
                  <span className={`status status-${invite.status}`}>{invite.status}</span>
                </td>
                <td>{new Date(invite.createdAt).toLocaleString()}</td>
                <td>{new Date(invite.expiresAt).toLocaleString()}</td>
                {/* null after that account was deleted (ON DELETE SET NULL) */}
                <td>{invite.createdBy ?? <em>deleted account</em>}</td>
                <td>{invite.usedBy ?? (invite.status === 'used' ? <em>deleted account</em> : '—')}</td>
                <td>
                  {invite.status === 'active' && (
                    <button className="danger" onClick={() => handleRevoke(invite)}>
                      Revoke
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
