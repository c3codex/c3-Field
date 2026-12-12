import { lazy, Suspense, useEffect } from "react"
import { isC3OpsHost } from "../c3ops/c3OpsRoutes"
const C2EnvironmentDoor = lazy(() => import("../c3_field_contribution/C2EnvironmentDoor"))
const MyEnvironmentEncounter = lazy(() => import("../c3_field_connect/MyEnvironmentEncounter"))
const CurrentStateAuthMount = lazy(() => import("../c3_field_connect/CurrentStateAuthMount"))
const C3PublicDocumentPage = lazy(() => import("../c3_field_connect/C3PublicDocumentPage"))
const LivingCircuitEncounter = lazy(() => import("../c3_field_connect/LivingCircuitEncounter"))
const RegisteredPublicationProjectionDoor = lazy(() => import("../c3_field_connect/RegisteredPublicationProjectionDoor"))
const C3OpsDoor = lazy(() => import("../c3ops/C3OpsDoor"))
const C3InitiativeSurfaceDoor = lazy(() => import("../c3_field_connect/C3InitiativeSurfaceDoor"))
const FieldReporterEncounter = lazy(() => import("../c3_field_connect/FieldReporterEncounter"))
const FieldReceiver = lazy(() => import("../c3_field_connect/FieldReceiver"))
const C3FieldRoot = lazy(() => import("../c3_field_connect/C3FieldRoot"))
import C3CommunityConnect, { HeldUnknownC3FieldRoute } from "../c3_field_connect/C3CommunityConnect"
import { resolveC3FieldRoute } from "../c3_field_connect/c3FieldRouting"
import { isC3FieldInitiativeHostCandidate, isC3FieldPersonalEnvironmentHost } from "../c3_field_connect/initiativeSurfaceHost"
import { isRegisteredPublicationProjectionHost } from "../c3_field_connect/registeredPublicationProjection"
import {resolveRegisteredInitiativeProjection} from "../c3_field_connect/registeredInitiativeProjection"
import OarOperationsConsole from "../c3_field_convergence/OarOperationsConsole"
import { supabase, supabaseConfigError } from "../integrations/supabase/client"
import Temple from "../measures_of_inanna/Temple"
import MeasuresRegistryRuntime from "../measures_registry/encounter_renderer/MeasuresRegistryOrchestrator"
import PublicWhitePaperLanding from "../publications/PublicWhitePaperLanding"
import { communityPotential } from "../publications/whitePaperContent"

type PageMetadata = {
  title: string
  description: string
  url: string
  canonicalUrl?: string
  ogUrl?: string
  rss?: {
    title: string
    href: string
  }
  image: string
  type: string
}

const REGISTRY_METADATA: PageMetadata = {
  title: "Measures Registry",
  description: "Computational Systems Governance. Governed Systems. Relational Operations.",
  url: "https://measuresregistry.com",
  image: "https://measuresregistry.com/og.jpeg",
  type: "website",
}

const REGISTRY_ROUTE_METADATA: Record<string, PageMetadata> = {
  "/home": {
    title: "Measures Registry | Computational Systems Governance",
    description: "Computational Systems Governance for governed systems and relational operations.",
    url: "https://measuresregistry.com/home",
    image: "https://measuresregistry.com/og.jpeg",
    type: "website",
  },
  "/connect": {
    title: "Connect | Measures Registry",
    description: "Connect with Measures Registry through questions about Computational Systems Governance, assessment, standing, governed progression, and unDrifted.",
    url: "https://measuresregistry.com/connect",
    image: "https://measuresregistry.com/og.jpeg",
    type: "website",
  },
  "/ai-operations-assessment": {
    title: "Assess the Environment | Measures Registry",
    description: "Assess the environment around AI use. Identify structural conditions affecting authority, review, accountability, and operational stability.",
    url: "https://measuresregistry.com/ai-operations-assessment",
    image: "https://measuresregistry.com/og.jpeg",
    type: "website",
  },
  "/structural-drift": {
    title: "Structural Drift | unDrifted",
    description:
      "Structural Drift is now a diagnostic concept within unDrifted, the Measures Registry publication on structural drift and governed AI operations.",
    url: "https://measuresregistry.com/undrifted",
    canonicalUrl: "https://measuresregistry.com/undrifted",
    ogUrl: "https://measuresregistry.com/structural-drift",
    image: "https://measuresregistry.com/og.jpeg",
    type: "website",
  },
  "/undrifted": {
    title: "unDrifted | Measures Registry",
    description: "Reporting on structural drift in AI systems—examining the authority, operations, environments, and responsibility behind consequential outcomes.",
    url: "https://measuresregistry.com/undrifted",
    rss: {
      title: "unDrifted RSS",
      href: "https://measuresregistry.com/undrifted/rss.xml",
    },
    image: "https://measuresregistry.com/og.jpeg",
    type: "website",
  },
  "/publish-undrifted": {
    title: "publish_undrifted | unDrifted",
    description: "Governed passage surface for env.role_call, Persistence, and unDrifted publication admission.",
    url: "https://measuresregistry.com/publish-undrifted",
    image: "https://measuresregistry.com/og.jpeg",
    type: "website",
  },
  "/undrifted/field-findings-2026-w28": {
    title: "Field Findings 2026-W28 | unDrifted",
    description: "Weekly observations from the Field, July 4-10, 2026.",
    url: "https://measuresregistry.com/undrifted/field-findings-2026-w28",
    image:
      "https://zfihrspxvennjzazxcbj.supabase.co/storage/v1/object/public/measures-registry/field_findings_section_banner_2026_w28_v1.webp",
    type: "article",
  },
  "/undrifted/ai-agents-are-not-entering-empty-systems": {
    title: "AI Agents Are Not Entering Empty Systems | unDrifted",
    description: "unDrifted Response 001.",
    url: "https://measuresregistry.com/undrifted/ai-agents-are-not-entering-empty-systems",
    image:
      "https://zfihrspxvennjzazxcbj.supabase.co/storage/v1/object/public/measures-registry/undrifted_response_section_banner_2026_w28_v1.webp",
    type: "article",
  },
  "/undrifted/the-pair-over-time": {
    title: "The Pair Over Time | unDrifted",
    description:
      "Mapped & Measured 002 reflects on sustained human-AI collaboration, the pair over time, and the limits of what present evidence can support.",
    url: "https://measuresregistry.com/undrifted/the-pair-over-time",
    image:
      "https://zfihrspxvennjzazxcbj.supabase.co/storage/v1/object/public/measures-registry/undrifted/issues/issue-002/mapped-measured-002/paragraph/mapped_measured_002_pair_over_time_banner_2000x1000_v1.webp",
    type: "article",
  },
  "/undrifted/who-ordered-all-this-compute": {
    title: "Who Ordered All This Compute? | unDrifted",
    description:
      "Mapped & Measured 003 compares visible AI adoption with the capital, energy, water, land, and infrastructure commitments being made upstream.",
    url: "https://measuresregistry.com/undrifted/who-ordered-all-this-compute",
    image:
      "https://zfihrspxvennjzazxcbj.supabase.co/storage/v1/object/public/measures-registry/undrifted/issues/issue-002/mapped-measured-003/paragraph/mapped_measured_003_paragraph_banner_2000x1000_v1.webp",
    type: "article",
  },
  "/undrifted/the-boundary-problem": {
    title: "The Boundary Problem | unDrifted",
    description:
      "Drift Report 002 examines capability, authority, execution boundaries, and why useful AI needs governed passage before capability becomes consequence.",
    url: "https://measuresregistry.com/undrifted/the-boundary-problem",
    image:
      "https://zfihrspxvennjzazxcbj.supabase.co/storage/v1/object/public/measures-registry/undrifted/issues/issue-002/drift-report-002/paragraph/drift_report_002_boundary_problem_banner_2000x1000_v1.webp",
    type: "article",
  },
  "/undrifted/environmentally-enabled": {
    title: "Environmentally Enabled | unDrifted",
    description:
      "Drift Report 003 asks what made the action possible, locating agent behavior inside inherited permissions, monitoring boundaries, and effect-capable environments.",
    url: "https://measuresregistry.com/undrifted/environmentally-enabled",
    image:
      "https://zfihrspxvennjzazxcbj.supabase.co/storage/v1/object/public/measures-registry/undrifted/issues/issue-002/drift-report-003/paragraph/drift_report_003_environmentally_enabled_banner_2000x1000_v1.webp",
    type: "article",
  },
  "/about": {
    title: "Connect | Measures Registry",
    description: "Connect with Measures Registry through questions about Computational Systems Governance, assessment, standing, governed progression, and unDrifted.",
    url: "https://measuresregistry.com/connect",
    canonicalUrl: "https://measuresregistry.com/connect",
    ogUrl: "https://measuresregistry.com/about",
    image: "https://measuresregistry.com/og.jpeg",
    type: "website",
  },
  "/about-measures-registry": {
    title: "Connect | Measures Registry",
    description: "Connect with Measures Registry through questions about Computational Systems Governance, assessment, standing, governed progression, and unDrifted.",
    url: "https://measuresregistry.com/connect",
    canonicalUrl: "https://measuresregistry.com/connect",
    ogUrl: "https://measuresregistry.com/about-measures-registry",
    image: "https://measuresregistry.com/og.jpeg",
    type: "website",
  },
  "/privacy": {
    title: "Privacy Policy | Measures Registry",
    description: "How Measures Registry collects, uses, and protects your information.",
    url: "https://measuresregistry.com/privacy",
    image: "https://measuresregistry.com/og.jpeg",
    type: "website",
  },
  "/terms": {
    title: "Terms of Use | Measures Registry",
    description: "Terms governing use of Measures Registry and the services of C3 COMMUNITY PARTNERS DAO LLC.",
    url: "https://measuresregistry.com/terms",
    image: "https://measuresregistry.com/og.jpeg",
    type: "website",
  },
}

const REGISTRY_ROUTE_UNITS: Record<string, string> = {
  "/ai-operations-assessment": "ai_operations_assessment_landing",
  "/structural-drift": "structural_drift_landing",
  "/undrifted": "undrifted_publication_landing",
}

const INANNA_METADATA = {
  title: "Measures of Inanna",
  description: "A ceremonial exhibition of sacred measure & immutable memory.",
  url: "https://www.measuresofinanna.com",
  image: "https://www.measuresofinanna.com/og.png",
  type: "website",
}

const C3_FIELD_METADATA = {
  title: "The Million Dollar Mission | c3 Community Partners",
  description: "One small town. One live test of what becomes possible when a community can connect the people, resources, places, and possibilities it already has.",
  url: "https://c3field.online",
  image: "https://c3field.online/og.jpeg",
  type: "website",
}

const C3_COMMUNITY_POTENTIAL_METADATA = {
  title: "Community Potential | c3 Community Partners",
  description: "A Systems Model for Participation, Contribution, Creation, and Shared Value. Public white paper from c3 Community Partners.",
  url: "https://c3field.online/community-potential",
  image: "https://c3field.online/og.jpeg",
  type: "article",
}

const C3_OPS_METADATA = {
  title: "c3 Field Operations",
  description: "c3 Field Convergence operations spine.",
  url: "https://c3field.online/c3ops",
  image: "https://c3field.online/og.jpeg",
  type: "website",
}

function isMeasuresRegistryHost(hostname: string) {
  return hostname === "measuresregistry.com" || hostname === "www.measuresregistry.com"
}

function isMeasuresOfInannaHost(hostname: string) {
  return hostname === "measuresofinanna.com" || hostname === "www.measuresofinanna.com"
}

function isC3FieldHost(hostname: string) {
  return hostname === "c3field.online" || hostname === "www.c3field.online"
}

// Cloudflare issues a 308 redirect adding a trailing slash to every non-root route
// (e.g. /about -> /about/), so window.location.pathname never matches the bare keys in
// REGISTRY_ROUTE_UNITS/REGISTRY_ROUTE_METADATA in production. Strip it before lookup,
// mirroring MeasuresRegistryOrchestrator's own normalizePathname().
function normalizePathname(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname
}

function setMeta(selector: string, content: string) {
  const element = document.head.querySelector<HTMLMetaElement>(selector)
  if (element) element.content = content
}

function setCanonical(href: string) {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!element) {
    element = document.createElement("link")
    element.rel = "canonical"
    document.head.appendChild(element)
  }
  element.href = href
}

function setRssAlternate(rss: PageMetadata["rss"] | undefined) {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="alternate"][type="application/rss+xml"][data-managed="registry-rss"]')
  if (!rss) {
    element?.remove()
    return
  }
  if (!element) {
    element = document.createElement("link")
    element.rel = "alternate"
    element.type = "application/rss+xml"
    element.setAttribute("data-managed", "registry-rss")
    document.head.appendChild(element)
  }
  element.title = rss.title
  element.href = rss.href
}

function stringFromRecord(record: Record<string, unknown>, key: string) {
  const value = record[key]
  return typeof value === "string" && value.trim() ? value : null
}

function metadataFromGovernedRow(row: { metadata: Record<string, unknown> | null } | null): PageMetadata | null {
  const metadata = row?.metadata
  const seo = metadata?.seo
  if (!metadata || typeof seo !== "object" || Array.isArray(seo)) return null
  if (metadata.route_authority !== "registry" || metadata.frontend_role !== "renderer") return null

  const seoRecord = seo as Record<string, unknown>
  const title = stringFromRecord(seoRecord, "title")
  const description = stringFromRecord(seoRecord, "description")
  const canonicalUrl = stringFromRecord(seoRecord, "canonical_url")
  const ogUrl = stringFromRecord(seoRecord, "og_url")
  const image = stringFromRecord(seoRecord, "og_image") ?? stringFromRecord(seoRecord, "twitter_image")
  const type = stringFromRecord(seoRecord, "og_type")

  if (!title || !description || !canonicalUrl || !image || !type) return null

  return { title, description, url: canonicalUrl, canonicalUrl, ogUrl: ogUrl ?? canonicalUrl, image, type }
}

function missingGovernedRouteMetadata(pathname: string): PageMetadata {
  return {
    title: "Measures Registry Route Metadata Missing",
    description: `Governed route metadata is not seated for ${pathname}.`,
    url: `https://measuresregistry.com${pathname}`,
    image: "https://measuresregistry.com/og.jpeg",
    type: "website",
  }
}

function applyPageMetadata(metadata: PageMetadata) {
  const canonicalUrl = metadata.canonicalUrl ?? metadata.url
  const ogUrl = metadata.ogUrl ?? metadata.url
  document.title = metadata.title
  setMeta('meta[name="description"]', metadata.description)
  setCanonical(canonicalUrl)
  setMeta('meta[property="og:type"]', metadata.type)
  setMeta('meta[property="og:title"]', metadata.title)
  setMeta('meta[property="og:description"]', metadata.description)
  setMeta('meta[property="og:url"]', ogUrl)
  setMeta('meta[property="og:image"]', metadata.image)
  setMeta('meta[name="twitter:card"]', "summary_large_image")
  setMeta('meta[name="twitter:title"]', metadata.title)
  setMeta('meta[name="twitter:description"]', metadata.description)
  setMeta('meta[name="twitter:image"]', metadata.image)
  setRssAlternate(metadata.rss)
}

export default function App() {
  const mode = import.meta.env.MODE
  const hostname = window.location.hostname
  const isOpsHost = isC3OpsHost(hostname)
  const isRegistryHost = isMeasuresRegistryHost(hostname)
  const isRegisteredPublicationHost = isRegisteredPublicationProjectionHost(hostname)
  const isInannaHost = isMeasuresOfInannaHost(hostname)
  const isC3Host = isC3FieldHost(hostname)
  const isC3PersonalHost = isC3FieldPersonalEnvironmentHost(hostname)
  const isC3InitiativeHost = isC3FieldInitiativeHostCandidate(hostname)
  const c3Route = resolveC3FieldRoute(window.location.pathname)

  useEffect(() => {
    let cancelled = false

    if (isOpsHost) {
      applyPageMetadata({ ...C3_OPS_METADATA, title: "c3Ops", url: "https://c3ops.c3field.online", canonicalUrl: "https://c3ops.c3field.online" })
      return () => { cancelled = true }
    }

    if (isRegisteredPublicationHost) {
      const routeUnit=REGISTRY_ROUTE_UNITS["/undrifted"]
      if(supabaseConfigError) return () => { cancelled = true }
      void supabase
        .from("measures_registry")
        .select("metadata")
        .eq("registry_key",routeUnit)
        .eq("is_active",true)
        .maybeSingle()
        .then(({data,error})=>{
          if(cancelled||error)return
          const metadata=metadataFromGovernedRow(data)
          if(metadata)applyPageMetadata(metadata)
        })
      return () => { cancelled = true }
    }

    if (isC3PersonalHost) {
      document.title = "My Environment | c3 Community Partners"
      setCanonical("https://my.c3field.online/")
      return () => { cancelled = true }
    }

    if (isC3InitiativeHost) {
      if (hostname === "47pct.c3field.online" && window.location.pathname.startsWith("/field-reporter/"))
        return () => { cancelled = true }
      void fetch("/api/public-surface",{headers:{accept:"application/json"},cache:"no-store"})
        .then(response=>response.ok?response.json():null)
        .then(async body=>{
          const surface=resolveRegisteredInitiativeProjection(body,hostname)
          if(cancelled||!surface)return
          if(surface.initiativeKey==="47pct"&&surface.publicPresentation){
            const presentation=surface.publicPresentation
            const title=String(presentation.og_title||"")
            const description=String(presentation.og_description||"")
            const canonical=window.location.pathname==="/connect" ? new URL(surface.connectRoute,surface.canonicalUrl).href : surface.canonicalUrl
            const assetKey=String(presentation.og_image_asset_key||"")
            const og=surface.openGraphContract
            if(title&&description&&canonical&&assetKey&&og?.image_asset_key===assetKey&&og.social_delivery_uri){
              applyPageMetadata({
                title,
                description,
                url:canonical,
                canonicalUrl:canonical,
                image:og.social_delivery_uri,
                type:"website",
              })
            }
            return
          }

          const response=await fetch("/api/c3-public-presentation",{headers:{accept:"application/json"}})
          if(!response.ok)return
          const presentationBody=await response.json()
          if(cancelled||presentationBody?.standing!=="bounded_public_runtime"||presentationBody?.surface?.webpacKey!==surface.webpacKey||!presentationBody?.presentation)return
          const presentation=presentationBody.presentation as Record<string,any>
          const seo=presentation.seo as Record<string,string>|undefined
          if(seo?.title&&seo?.description&&seo?.canonical_url){
            applyPageMetadata({
              title:seo.title,
              description:seo.description,
              url:window.location.pathname==="/connect" ? new URL(surface.connectRoute,surface.canonicalUrl).href : surface.canonicalUrl,
              canonicalUrl:window.location.pathname==="/connect" ? new URL(surface.connectRoute,surface.canonicalUrl).href : surface.canonicalUrl,
              image:window.location.origin+"/api/free-media?asset="+String(seo.og_image_asset_key||presentation.media_roles?.og_master),
              type:seo.og_type||"website",
            })
          }
        })
        .catch(()=>{})
      return () => { cancelled = true }
    }

    if (isC3Host || mode === "c3field") {
      if (c3Route.kind === "operations") {
        applyPageMetadata(C3_OPS_METADATA)
        return () => { cancelled = true }
      }
      if (c3Route.kind === "publication") {
        applyPageMetadata(C3_COMMUNITY_POTENTIAL_METADATA)
        return () => { cancelled = true }
      }
      if (c3Route.kind === "encounter") {
        void fetch("/api/c3-root-presentation",{headers:{accept:"application/json"},cache:"no-store"})
          .then(response=>response.ok?response.json():null)
          .then(body=>{
            if(cancelled||body?.standing!=="bounded_public_runtime")return
            const encounter=body.manifest?.composition?.public_encounters?.living_circuit as Record<string,any>|undefined
            const seo=encounter?.seo as Record<string,string>|undefined
            if(encounter?.route!=="/living-circuit"
              || encounter?.standing_created!==false
              || !seo?.title
              || !seo?.description
              || !seo?.canonical_url
              || !seo?.og_image_runtime_uri)return
            applyPageMetadata({
              title:seo.title,
              description:seo.description,
              url:seo.canonical_url,
              canonicalUrl:seo.canonical_url,
              ogUrl:seo.og_url||seo.canonical_url,
              image:"https://c3field.online"+seo.og_image_runtime_uri,
              type:seo.og_type||"website",
            })
          })
          .catch(()=>{})
        return () => { cancelled = true }
      }
      if (c3Route.kind === "connect" && c3Route.pathname === "/") {
        void fetch("/api/c3-root-presentation",{headers:{accept:"application/json"},cache:"no-store"})
          .then(response=>response.ok?response.json():null)
          .then(body=>{
            if(cancelled||body?.standing!=="bounded_public_runtime")return
            const og=body.manifest?.og_share_presentation as Record<string,string>|undefined
            if(og?.title&&og?.description&&og?.canonical_url&&og?.image_runtime_uri){
              applyPageMetadata({title:og.title,description:og.description,url:og.canonical_url,canonicalUrl:og.canonical_url,image:"https://c3field.online"+og.image_runtime_uri,type:"website"})
            }
          }).catch(()=>{})
        return () => { cancelled = true }
      }
      applyPageMetadata(C3_FIELD_METADATA)
      void fetch("/api/c3-public-presentation",{headers:{accept:"application/json"}})
        .then(response=>response.ok?response.json():null)
        .then(body=>{
          if(cancelled||!body?.presentation) return
          const presentation=body.presentation as Record<string,any>
          const seo=presentation.seo as Record<string,string>|undefined
          const navDoc=c3Route.pathname==="/privacy"?presentation.privacy_document:c3Route.pathname==="/terms"?presentation.terms_document:c3Route.pathname==="/contact"?presentation.contact_document:null
          if(navDoc){
            applyPageMetadata({
              title:String(navDoc.title||"c3 Community Partners")+" | c3 Community Partners",
              description:c3Route.pathname==="/privacy"?"How c3Field handles participant information and governed records.":c3Route.pathname==="/terms"?"Terms governing public site use and participation through c3Field.":"Contact c3 Community Partners.",
              url:"https://c3field.online"+c3Route.pathname,
              image:"https://c3field.online/api/free-media?asset="+String(presentation.media_roles?.og_master||"c3_field_mdm_c3_center_og_master_v1"),
              type:"website",
            })
            return
          }
          if(seo?.title&&seo?.description&&seo?.canonical_url){
            applyPageMetadata({
              title:seo.title,
              description:seo.description,
              url:seo.canonical_url,
              image:"https://c3field.online/api/free-media?asset="+String(seo.og_image_asset_key||presentation.media_roles?.og_master),
              type:seo.og_type||"website",
            })
          }
        })
        .catch(()=>{})
      return () => { cancelled = true }
    }

    if (isInannaHost || mode === "inanna") {
      applyPageMetadata(INANNA_METADATA)
      return () => { cancelled = true }
    }

    const pathname = normalizePathname(window.location.pathname)
    const routeUnit = REGISTRY_ROUTE_UNITS[pathname]

    if (!routeUnit) {
      applyPageMetadata(REGISTRY_ROUTE_METADATA[pathname] ?? REGISTRY_METADATA)
      return () => { cancelled = true }
    }

    applyPageMetadata(REGISTRY_ROUTE_METADATA[pathname] ?? REGISTRY_METADATA)

    if (supabaseConfigError) return () => { cancelled = true }

    void supabase
      .from("measures_registry")
      .select("metadata")
      .eq("registry_key", routeUnit)
      .eq("is_active", true)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          applyPageMetadata(missingGovernedRouteMetadata(pathname))
          return
        }
        applyPageMetadata(metadataFromGovernedRow(data) ?? missingGovernedRouteMetadata(pathname))
      })

    return () => { cancelled = true }
  }, [c3Route.kind, isC3Host, isC3PersonalHost, isC3InitiativeHost, isInannaHost, isOpsHost, isRegisteredPublicationHost, mode])

  if (isOpsHost) return <Suspense fallback={<p role="status">Opening c3Ops…</p>}><C3OpsDoor /></Suspense>

  if (isRegisteredPublicationHost)
    return <Suspense fallback={<p role="status">Resolving c3 Field publication projection…</p>}><RegisteredPublicationProjectionDoor /></Suspense>

  if (isRegistryHost) {
    return <MeasuresRegistryRuntime />
  }

  if (isInannaHost) {
    return <Temple />
  }

  if (isC3PersonalHost) {
    const personalPath = normalizePathname(window.location.pathname)
    if (personalPath === "/" || personalPath === "/my-environment" || personalPath === "/account/recovery")
      return <Suspense fallback={<p>Opening your environment…</p>}><CurrentStateAuthMount /></Suspense>
    if (personalPath === "/c2")
      return <Suspense fallback={<p>Loading environment…</p>}><C2EnvironmentDoor /></Suspense>
    return <HeldUnknownC3FieldRoute pathname={personalPath} />
  }

  if (isC3InitiativeHost) {
    if (hostname === "47pct.c3field.online" && window.location.pathname.startsWith("/field-reporter/"))
      return <Suspense fallback={<p>Resolving publication…</p>}><FieldReporterEncounter /></Suspense>
    return <Suspense fallback={<p>Resolving initiative surface…</p>}><C3InitiativeSurfaceDoor /></Suspense>
  }

  if (isC3Host || mode === "c3field") {
    if (c3Route.kind === "environment") return <Suspense fallback={<p>Opening your environment…</p>}><MyEnvironmentEncounter /></Suspense>
    if (c3Route.kind === "c2_shell") return <Suspense fallback={<p>Loading environment…</p>}><C2EnvironmentDoor /></Suspense>
    if (c3Route.kind === "operations") return <OarOperationsConsole />
    if (c3Route.kind === "publication") return <PublicWhitePaperLanding paper={communityPotential} />
    if (c3Route.kind === "encounter") return <Suspense fallback={<p>Opening the Living Circuit…</p>}><LivingCircuitEncounter /></Suspense>
    if (c3Route.kind === "public_document") return <Suspense fallback={<p>Loading document…</p>}><C3PublicDocumentPage kind={c3Route.pathname === "/privacy" ? "privacy" : c3Route.pathname === "/terms" ? "terms" : "contact"} /></Suspense>
    if (c3Route.pathname === "/contribute" || c3Route.pathname === "/create") {
      return <Suspense fallback={<p>Resolving encounter…</p>}><FieldReceiver key={c3Route.pathname} path={c3Route.pathname} /></Suspense>
    }
    if (c3Route.kind === "held_unknown") return <HeldUnknownC3FieldRoute pathname={c3Route.pathname} />
    if (c3Route.kind === "connect" && c3Route.pathname === "/connect") return <C3CommunityConnect />
    return <Suspense fallback={<p>Opening c3 Field…</p>}><C3FieldRoot /></Suspense>
  }

  if (mode === "inanna") {
    return <Temple />
  }

  return <MeasuresRegistryRuntime />
}
