import { checkPresentation, presentProof, validNomination, type Presentation } from "./registrarProof"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { createClient } from "@supabase/supabase-js"
import { isC3OpsHost } from "./c3OpsRoutes"

function openClient() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key || !url.startsWith("https://") || !isC3OpsHost(location.hostname) ||
      location.protocol !== "https:" || window.top !== window.self) return null
  return createClient(url, key, {
    auth: { persistSession: false, detectSessionInUrl: false, autoRefreshToken: true, storageKey: "c3ops-registrar" }
  })
}

export function RegistrarCarrier() {
  const [client] = useState(openClient)
  const [signedIn, setSignedIn] = useState(false)
  const [ref, setRef] = useState(()=>{
    const nomination=new URLSearchParams(location.search).get("nomination")||""
    return validNomination.test(nomination)?nomination:""
  })
  const [view, setView] = useState<Presentation | null>(null)
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const generation = useRef(0)
  const signing = useRef(false)
  function clear() {
    generation.current++
    setView(null); setRef(""); setMessage(""); setSignedIn(false); setBusy(false)
  }
  useEffect(() => {
    if (!client) return
    const { data } = client.auth.onAuthStateChange(event => {
      if (event === "SIGNED_OUT" || (event === "SIGNED_IN" && !signing.current)) clear()
    })
    const leave = () => {
      clear()
      void client.auth.stopAutoRefresh()
    }
    window.addEventListener("pagehide", leave)
    return () => {
      generation.current++
      data.subscription.unsubscribe()
      window.removeEventListener("pagehide", leave)
      void client.auth.stopAutoRefresh()
    }
  }, [client])
  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!client || busy || signing.current) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const id = ++generation.current
    signing.current = true
    setBusy(true); setMessage("")
    try {
      const result = client.auth.signInWithPassword({
        email: String(fields.get("email")).trim(), password: String(fields.get("password"))
      })
      form.reset()
      const { data, error } = await result
      if (id !== generation.current) return
      if (error || !data.session) throw Error()
      await client.auth.startAutoRefresh()
      if (id === generation.current) setSignedIn(true)
    } catch {
      if (id === generation.current) setMessage("Sign-in unavailable. No identity proof was submitted.")
    } finally {
      signing.current = false
      if (id === generation.current) setBusy(false)
    }
  }
  async function check(write: boolean) {
    if (!client || !signedIn || busy || !validNomination.test(ref)) return
    if (write && (view?.status !== "ready" || view.nomination !== ref)) return
    const id = ++generation.current
    setBusy(true); setMessage(""); setView(null)
    try {
      const v = write && view ? await presentProof(client, view) : await checkPresentation(client, ref)
      if (id === generation.current) setView(v)
    } catch {
      if (id === generation.current) setMessage(write
        ? "Proof unverified. Check the nomination before any further submission."
        : "Unable to verify this nomination and session. Enrollment status remains unknown.")
    } finally {
      if (id === generation.current) setBusy(false)
    }
  }
  return <main className="ops-room ops-proof">
    <a className="ops-brand" href="/">c3Ops</a>
    <section className="ops-env">
      <p className="ops-kicker">Registrar</p>
      <h1>Present identity proof</h1>
      {!client ? <p>Secure sign-in is unavailable here.</p> : !signedIn ?
        <form onSubmit={signIn} method="post">
          <p>Use your own existing c3Field account. Never use an Operator or worker credential.</p>
          <label>Email<input name="email" type="email" autoComplete="username" required /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
          <button disabled={busy}>Sign in</button>
        </form> : <>
          <p>Sign-in verified for this tab. Checking a nomination does not submit proof.</p>
          <label>Nomination reference<input autoComplete="off" spellCheck={false} value={ref} disabled={busy}
            onChange={e => { setRef(e.target.value.trim()); setView(null); setMessage("") }} /></label>
          <button disabled={busy || !validNomination.test(ref)} onClick={() => check(false)}>Check nomination</button>
          {view && <>
            <dl>{(["principal","role","envpac"] as const).map(k => <div key={k}><dt>{k}</dt><dd>{view[k]}</dd></div>)}</dl>
            {view.status === "ready" ? <>
              <p>Continue only if this nomination is yours. Proof records account control for independent confirmation. It grants no execution rights.</p>
              <button disabled={busy} onClick={() => check(true)}>Present my proof</button>
            </> : <>
              <p>{view.status === "bound" ? "Continuing designation verified." : "Proof recorded. Operator confirmation is pending."}</p>
              <p>Only share the proof reference through the governed return route.</p>
              <code>{view.receipt}</code>
            </>}
          </>}
          <button disabled={busy} onClick={async () => {
            clear()
            try { await client.auth.signOut({scope:"local"}) } finally { window.location.replace("/registrar") }
          }}>Sign out</button>
        </>}
      <p role="status">{busy ? "Checkingâ€¦" : message}</p>
    </section>
  </main>
}
