import {createNativeConnectionSend} from './native-connection-send.mjs';
import {createNativeCanopyController} from "./native-canopy-controller.mjs"
import {createNativeInvitationController} from "./native-invitation-controller.mjs"
import MySparksPanel from "./MySparksPanel"
import {CurrentStateGlyphPresentation} from "./CurrentStateGlyphPresentation"
import type {CurrentStatePresentation} from "../../functions/_lib/current-state-presentation"
import {DnrBackdrop} from "../shared/DnrBackdrop"
import {FormEvent,useEffect,useRef,useState} from "react"
import EternalFlame from "./EternalFlame"
import {type ProfileContract} from "./ProfilePacPanel"
import MyPacsPanel from "./MyPacsPanel"
import CurrentConstellation,{type CurrentToken} from "./CurrentConstellation"
import OperationsPanel from "./OperationsPanel"
import {readCanComEmailResponse} from "../lib/cancom-email-response"
import {
  decryptCanComMessage,
  encryptCanComMessage,
  ensureCanComDeviceIdentity,
  retainCanComDeviceIdentity,
  type CanComDeviceBundle,
  type CanComDeviceIdentity,
  type CanComResolvableMessage
} from "../lib/cancom-e2ee"

type EnvPayload={
  authenticated:boolean
  provider_authenticated?:boolean
  current_state_glyph_presentation?:Parameters<typeof CurrentStateGlyphPresentation>[0]["evidence"]
  current_state_presentation?:CurrentStatePresentation|null
  standing:string
  owner?:{display_name:string|null}
  environment?:{env_key:string;environment_name:string;environment_class:string;standing:string;is_active:boolean;is_canonical:boolean}
  envpac?:{envpac_key:string;version:string;standing:string;owner_subject_type:string;custodian_subject_type:string;custodian_subject_key:string;custody_provider:string;portable:boolean;environment_bindings:unknown;rooted_systems:unknown;packages:unknown;profile_pac?:ProfileTruth|null}
  presentation?:{opening_visual_asset_key:string;opening_visual_url:string;source_webpac_key:string;owner_changeable:boolean;selection_standing:string;selected_at?:string;updated_at?:string}|null
  operator_context?:{
    resolution:"operator_context_resolved"|"operator_context_none"|"operator_context_held"
    operator_count?:number
    operators?:Array<{operator_identifier?:string;operator_role?:string;boundary?:string}>
  }|null
}
type RuntimeComponent={
  primitive_key:string
  primitive_class:string
  display_label:string
  renderer_key:string
  runtime_endpoint?:string|null
  sort_order:number
  config?:Record<string,unknown>
}
type ComponentPayload={authenticated:boolean;standing:string;runtime_component_contract?:string;runtime_component_count?:number;relational_condition_contract?:string;relational_condition_count?:number;contextual_component_count?:number;components?:RuntimeComponent[];contextual_components?:RuntimeComponent[];primitive_contract?:string;primitive_count?:number;primitives?:RuntimeComponent[];primitive_compatibility_deprecated?:boolean}
type ComponentGroupKey="core"|"work"|"relations"|"other"
type InitiativeComponent={component_key:string;renderer_key:string;sort_order:number;config?:Record<string,unknown>}
type Initiative={initiative_key:string;initiative_envpac_key:string;target_environment_key?:string|null;visibility_source:string;context_class?:string;context_classes?:string[];initiative_operator_binding_key?:string|null;operator_class?:string|null;operator_role?:string|null;invite_context_allowed?:boolean;components:InitiativeComponent[]}
type InitiativePayload={authenticated:boolean;standing:string;initiatives?:Initiative[]}
type LedgerEntry={entry_key:string;entry_type:string;title?:string|null;body:string;related_route?:string|null;standing:string;created_at:string}
type ConnectionMessage=CanComResolvableMessage
type NativeConnection={
  connection_key:string
  source_relationship_key:string
  target_relationship_key:string
  standing:string
  formed_at:string
  other:{relationship_key:string;display_name:string|null}
  messages:ConnectionMessage[]
}
type InitiativeConnection={
  visibility_key:string
  initiative_key:string
  initiative_envpac_key:string
  target_environment_key?:string|null
  visibility_source:string
  source_ref:string
  standing:string
  visible_at:string
  metadata?:Record<string,unknown>
}
type PublicationNotification={notification_key:string;publication_event_key:string;initiative_key:string;title:string;summary?:string|null;target_context_key:string;standing:"unread"|"read";published_at:string;read_at?:string|null;metadata?:Record<string,unknown>}
type ConnectionsPayload={authenticated:boolean;standing:string;entries?:LedgerEntry[];native_connections?:NativeConnection[];initiative_connections?:InitiativeConnection[];publication_notifications?:PublicationNotification[];unread_publication_notification_count?:number}
type CanopyReference={updated_at:string;reference_key:string;surface_label:string;display_label?:string|null;external_url:string;handle?:string|null;sort_order:number}
type CanopyPayload={standing:string;references?:CanopyReference[]}
type CalendarEvent={
  event_key:string
  title:string
  event_type:string
  start_at:string
  end_at:string
  timezone:string
  event_state:string
  related_relationship_key?:string|null
  related_context_type?:string|null
  related_context_key?:string|null
  location_text?:string|null
  notes?:string|null
  external_projection_state:string
  google_event_url?:string|null
  meet_url?:string|null
}
type CalendarPayload={authenticated:boolean;standing:string;authority?:string;external_projection?:string;events?:CalendarEvent[]}
type ProfileTruth={
  projection_standing?:string
  standing?:string
  pac_key?:string
  profile?:{display_label:string;visibility_scope:string;profile_key:string;profile_class?:string;about?:string|null;interests?:string|null;open_to?:string[];location_region?:string|null}|null
  evaluation?:{completeness_state?:string;resolution_state?:string}
}
type ProfileIntakePayload={authenticated:boolean;standing:string;contract?:ProfileContract;resolved_profile_class?:string|null}
type ChazzMessage={role:"user"|"assistant";text:string}
type ChazzPayload={standing:string;runtime?:string;reason?:string;message?:string;messages?:ChazzMessage[]}
type CurrentPayload={authenticated:boolean;standing:string;semantics?:string;current_state_ref?:string|null;token_count?:number;tokens?:CurrentToken[]}
type AcquisitionProperty={property_key:string;display_name:string;city:string;county:string;lane:string;priority:number;asking_price?:number|null;acreage?:number|null;property_setup?:string|null;listing_status?:string|null;days_on_market?:number|null;oz_status:string;leverage_signal?:string|null;structure_signal:string;acquisition_standing:string;mdm_overlap_note?:string|null;metadata?:Record<string,unknown>}
type AcquisitionResolution={resolution_key:string;property_key:string;resolved_standing:string;resolution_reason:string;next_action?:string|null;effective_at:string}
type AcquisitionDirectory={relationship_key:string;primary_email:string;display_name?:string|null;organization?:string|null;relationship_standing:string}
type AcquisitionsPayload={authenticated:boolean;standing:string;authority?:string;properties?:AcquisitionProperty[];resolutions?:AcquisitionResolution[];directory?:AcquisitionDirectory[]}

type DirectoryContact={contact_key:string;email:string;display_name?:string|null;organization?:string|null;phone?:string|null;preferred_channel?:string;source_class?:string;standing?:string;updated_at?:string;metadata?:Record<string,unknown>}
type DirectoryPayload={authenticated:boolean;standing:string;contacts?:DirectoryContact[];contact?:DirectoryContact;message?:string}
type OwnerLifecycleBlocker={pac_key:string;pac_type?:string|null;owner_subject_type?:string|null;owner_subject_key?:string|null;ownership_resolution?:string|null}
type OwnerLifecyclePayload={
  authenticated?:boolean
  standing:string
  owned_pac_count?:number
  non_owned_reference_count?:number
  transfer_blockers?:OwnerLifecycleBlocker[]
  active_initiative_count?:number
  active_connection_count?:number
  manifest_sha256?:string|null
  disposition_options?:string[]
  message?:string
  receipt_key?:string
  manifest?:Record<string,unknown>
  termination_receipt_key?:string
  terminal_manifest?:Record<string,unknown>
}
type CanComSignature={display_name:string;title?:string|null;brand:string;legal_entity:string;model_path:string;email:string;website:string}
type CanComThread={thread_key:string;contact_key?:string|null;thread_subject?:string|null;work_context_type?:string|null;work_context_key?:string|null;last_direction?:string|null;unread_count:number;last_activity_at:string;contact?:DirectoryContact|null}
type CanComThreadMessage={message_ref_key:string;thread_key:string;direction:"outbound"|"inbound";provider_email_id:string;internet_message_id?:string|null;in_reply_to?:string|null;subject?:string|null;sender_ref?:string|null;recipient_ref?:string|null;delivery_standing:string;occurred_at:string;content_standing?:string;text?:string|null}
type CanComWorkspacePayload={authenticated:boolean;standing:string;signature?:CanComSignature;threads?:CanComThread[];contacts?:DirectoryContact[];selected_thread?:string|null;messages?:CanComThreadMessage[];message?:string}

async function readChazzJson(response:Response):Promise<ChazzPayload>{
  const contentType=(response.headers.get("content-type")||"").toLowerCase()
  if(!contentType.includes("application/json")){
    await response.text().catch(()=>"")
    throw new Error(response.ok
      ?"Chazz runtime is held because the API route did not resolve as JSON."
      :"Chazz runtime is unavailable from this environment.")
  }
  return await response.json() as ChazzPayload
}

const ARRIVAL_VIDEO="/api/free-media?asset=c3_field_c1me_arrival_video_v1"
const LIVE_BACKDROP="/api/free-media?asset=c3_field_c1me_live_backdrop_v1"

function text(value:unknown,fallback=""){return typeof value==="string"?value:fallback}
function initiativeLabel(initiative:Initiative){
  const entry=initiative.components.find(component=>component.renderer_key==="initiative.entry_card")
  const base=initiative.initiative_key==="47pct"?"4.7%":text(entry?.config?.title,initiative.initiative_key)
  return initiative.context_class==="operator"?base+" · Operator":base
}
function componentGroup(primitive:RuntimeComponent):ComponentGroupKey{
  if(["chazz","current","my_pacs","canopy","calendar"].includes(primitive.primitive_key))return "core"
  if(["native_connections","invite_connection"].includes(primitive.primitive_key))return "relations"
  if(primitive.renderer_key==="c1me.discovery"||primitive.renderer_key==="c1me.pipeline"||primitive.renderer_key==="c1me.acquisitions"||primitive.renderer_key==="c1me.operations"||primitive.renderer_key==="c1me.cancom_workspace"||primitive.renderer_key==="c1me.directory")return "work"
  return "other"
}
function componentMeta(primitive:RuntimeComponent){
  if(primitive.primitive_key==="current")return "retained relation"
  if(primitive.primitive_key==="my_pacs")return "personal custody & approval"
  if(primitive.primitive_key==="calendar")return "c3-native schedule"
  if(primitive.primitive_key==="acquisitions")return "PropPac · acquisition lifecycle"
  if(primitive.primitive_key==="operations")return "operator OAR optics"
  if(primitive.primitive_key==="cancom_workspace")return "compose · review · send · replies"
  if(primitive.primitive_key==="directory")return "owner-private working contacts"
  if(primitive.primitive_key==="native_connections")return "CanCom · people & initiative relations"
  if(primitive.primitive_key==="invite_connection")return "CanCom · invite passage"
  if(primitive.renderer_key==="c1me.discovery")return "evidence encounter"
  if(primitive.renderer_key==="c1me.pipeline")return "private operator view"
  if(primitive.primitive_key==="chazz")return "CURRENT-aware work"
  if(primitive.primitive_key==="canopy")return "external surfaces"
  return primitive.primitive_class.replace(/_/g," ")
}

export default function MyEnvironmentEncounter(){
  const [state,setState]=useState<"claiming"|"loading"|"intro"|"ready"|"held">("loading")
  const [data,setData]=useState<EnvPayload|null>(null)
  const [message,setMessage]=useState("Opening your environment…")
  const [runtimeComponents,setRuntimeComponents]=useState<RuntimeComponent[]>([])
  const [contextualComponents,setContextualComponents]=useState<RuntimeComponent[]>([])
  const [runtimeComponentContract,setRuntimeComponentContract]=useState("c1me_env_runtime_components_v6")
  const [initiatives,setInitiatives]=useState<Initiative[]>([])
  const [ledgerEntries,setLedgerEntries]=useState<LedgerEntry[]>([])
  const [nativeConnections,setNativeConnections]=useState<NativeConnection[]>([])
  const [initiativeConnections,setInitiativeConnections]=useState<InitiativeConnection[]>([])
  const [publicationNotifications,setPublicationNotifications]=useState<PublicationNotification[]>([])
  const [initiativeConnectionBusy,setInitiativeConnectionBusy]=useState(false)
  const [initiativeConnectionNotice,setInitiativeConnectionNotice]=useState("")
  const [canopy,setCanopy]=useState<CanopyReference[]>([])
  const [profileTruth,setProfileTruth]=useState<ProfileTruth|null>(null)
  const [profileContract,setProfileContract]=useState<ProfileContract|null>(null)

  const [ledgerType,setLedgerType]=useState("note")
  const [ledgerBody,setLedgerBody]=useState("")
  const [ledgerNotice,setLedgerNotice]=useState("")
  const [ledgerBusy,setLedgerBusy]=useState(false)

  const [selectedConnection,setSelectedConnection]=useState("")
  const [connectionMessageType,setConnectionMessageType]=useState("note")
  const [connectionMessage,setConnectionMessage]=useState("")
  const [connectionNotice,setConnectionNotice]=useState("")
  const [connectionBusy,setConnectionBusy]=useState(false)
  const cancomDeviceRef=useRef<CanComDeviceIdentity|null>(null)
  const [cancomE2eeStanding,setCancomE2eeStanding]=useState<"loading"|"ready"|"held">("loading")

  const [canopySurface,setCanopySurface]=useState("")
  const [canopyLabel,setCanopyLabel]=useState("")
  const [canopyUrl,setCanopyUrl]=useState("")
  const [canopyHandle,setCanopyHandle]=useState("")
  const [canopyNotice,setCanopyNotice]=useState("")
  const [canopyBusy,setCanopyBusy]=useState(false),[canopyPending,setCanopyPending]=useState(false)
  const [canopyEditing,setCanopyEditing]=useState<CanopyReference|null>(null)
  const nativeCanopy=useRef(createNativeCanopyController())

  const [profilePresentationAsset,setProfilePresentationAsset]=useState("")
  const [profileNotice,setProfileNotice]=useState("")

  const [inviteMessage,setInviteMessage]=useState("")
  const [inviteInitiative,setInviteInitiative]=useState("")
  const [inviteNotice,setInviteNotice]=useState("")
  const [inviteCopy,setInviteCopy]=useState("")
  const [inviteBusy,setInviteBusy]=useState(false)
  const [invitePending,setInvitePending]=useState(false)
  const nativeInvite=useRef(createNativeInvitationController())
  const deviceOwnerScope=useRef("primary")
  const nativeSend=useRef(createNativeConnectionSend())
  const [messagePending,setMessagePending]=useState(false)
  const [activePanel,setActivePanel]=useState<string|null>(null)
  const [stashItems,setStashItems]=useState<string[]|null>(null)
  const [stashNotice,setStashNotice]=useState("")
  const [stashBusy,setStashBusy]=useState(false)

  async function readStash(){
    setStashBusy(true)
    setStashItems(null)
    setStashNotice("")
    try{
      const response=await fetch("/api/my-environment-stash",{
        method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},
        body:JSON.stringify({action:"list",request_key:crypto.randomUUID()}),
      })
      const body=await response.json()
      if(!response.ok||body.standing!=="my_stash_resolved"||!Array.isArray(body.items)) throw new Error("stash_unavailable")
      setStashItems(body.items.flatMap((item:unknown)=>{
        const label=(item as {label?:unknown}|null)?.label
        return typeof label==="string"&&label.trim()?[label]:[]
      }))
    }catch{
      setStashNotice("My Stash is unavailable in this environment.")
    }finally{
      setStashBusy(false)
    }
  }
  const [environmentIndexOpen,setEnvironmentIndexOpen]=useState(false)
  const [runtimeNotice,setRuntimeNotice]=useState("")
  const [canopyLoaded,setCanopyLoaded]=useState(false)
  const [glyphResolved,setGlyphResolved]=useState(false)
  const [profileLoaded,setProfileLoaded]=useState(false)
  const [chazzMessages,setChazzMessages]=useState<ChazzMessage[]>([])
  const [chazzInput,setChazzInput]=useState("")
  const [chazzNotice,setChazzNotice]=useState("")
  const [chazzBusy,setChazzBusy]=useState(false)
  const [chazzLoaded,setChazzLoaded]=useState(false)
  const [currentTokens,setCurrentTokens]=useState<CurrentToken[]>([])
  const [currentLoaded,setCurrentLoaded]=useState(false)
  const [calendarEvents,setCalendarEvents]=useState<CalendarEvent[]>([])
  const [calendarLoaded,setCalendarLoaded]=useState(false)
  const [calendarTitle,setCalendarTitle]=useState("")
  const [calendarType,setCalendarType]=useState("meeting")
  const [calendarStart,setCalendarStart]=useState("")
  const [calendarEnd,setCalendarEnd]=useState("")
  const [calendarLocation,setCalendarLocation]=useState("")
  const [calendarNotes,setCalendarNotes]=useState("")
  const [calendarRelationship,setCalendarRelationship]=useState("")
  const [calendarContextType,setCalendarContextType]=useState("")
  const [calendarContextKey,setCalendarContextKey]=useState("")
  const [calendarNotice,setCalendarNotice]=useState("")
  const [calendarBusy,setCalendarBusy]=useState(false)
  const [acquisitionProperties,setAcquisitionProperties]=useState<AcquisitionProperty[]>([])
  const [acquisitionResolutions,setAcquisitionResolutions]=useState<AcquisitionResolution[]>([])
  const [acquisitionDirectory,setAcquisitionDirectory]=useState<AcquisitionDirectory[]>([])
  const [acquisitionsLoaded,setAcquisitionsLoaded]=useState(false)
  const [acquisitionNotice,setAcquisitionNotice]=useState("")
  const [directoryContacts,setDirectoryContacts]=useState<DirectoryContact[]>([])
  const [directoryName,setDirectoryName]=useState("")
  const [directoryOrganization,setDirectoryOrganization]=useState("")
  const [directoryEmail,setDirectoryEmail]=useState("")
  const [directoryPhone,setDirectoryPhone]=useState("")
  const [directoryNotice,setDirectoryNotice]=useState("")
  const [directoryBusy,setDirectoryBusy]=useState(false)

  const [ownerLifecycle,setOwnerLifecycle]=useState<OwnerLifecyclePayload|null>(null)
  const [ownerLifecycleNotice,setOwnerLifecycleNotice]=useState("")
  const [ownerLifecycleBusy,setOwnerLifecycleBusy]=useState(false)
  const [ownerExportReceipt,setOwnerExportReceipt]=useState("")
  const [ownerTerminationDisposition,setOwnerTerminationDisposition]=useState<"retain_c3_field_custody"|"portable_export">("retain_c3_field_custody")
  const [ownerTerminationText,setOwnerTerminationText]=useState("")
  const [ownerTerminationHistoryAck,setOwnerTerminationHistoryAck]=useState(false)
  const [ownerTerminationReentryAck,setOwnerTerminationReentryAck]=useState(false)

  const [cancomThreads,setCancomThreads]=useState<CanComThread[]>([])
  const [cancomMessages,setCancomMessages]=useState<CanComThreadMessage[]>([])
  const [cancomSignature,setCancomSignature]=useState<CanComSignature|null>(null)
  const [cancomSelectedThread,setCancomSelectedThread]=useState("")
  const [cancomTo,setCancomTo]=useState("")
  const [cancomDisplayName,setCancomDisplayName]=useState("")
  const [cancomOrganization,setCancomOrganization]=useState("")
  const [cancomSubject,setCancomSubject]=useState("")
  const [cancomBody,setCancomBody]=useState("")
  const [cancomWorkContextType,setCancomWorkContextType]=useState("")
  const [cancomWorkContextKey,setCancomWorkContextKey]=useState("")
  const [cancomComposeThread,setCancomComposeThread]=useState("")
  const [cancomNotice,setCancomNotice]=useState("")
  const [cancomDecision,setCancomDecision]=useState<Record<string,unknown>|null>(null)
  const [cancomBusy,setCancomBusy]=useState(false)


  function signaturePreview(){
    const sig=cancomSignature
    return [
      cancomBody.trim(),
      "",
      sig?.display_name||"Stephanie Joanne Gaffney",
      sig?.legal_entity||"c3 Community Partners DAO, LLC",
      sig?.model_path||"Connect · Contribute · Create",
      (sig?.email||"connect@c3field.online")+" | "+(sig?.website||"c3field.online")
    ].join("\n")
  }

  async function refreshDirectory(){
    try{
      const response=await fetch("/api/my-environment-directory",{headers:{accept:"application/json"}})
      const body=await response.json() as DirectoryPayload
      if(!response.ok||body.standing!=="resolved")throw new Error(body.message||"Directory did not resolve.")
      setDirectoryContacts(body.contacts||[])
    }catch(error){setDirectoryNotice(error instanceof Error?error.message:"Directory did not resolve.")}
  }

  async function refreshOwnerLifecycle(){
    setOwnerLifecycleNotice("")
    try{
      const response=await fetch("/api/my-environment-owner-lifecycle",{headers:{accept:"application/json"}})
      const body=await response.json() as OwnerLifecyclePayload
      if(!response.ok||body.standing!=="resolved")throw new Error(body.message||"Ownership state did not resolve.")
      setOwnerLifecycle(body)
    }catch(error){
      setOwnerLifecycle(null)
      setOwnerLifecycleNotice(error instanceof Error?error.message:"Ownership state did not resolve.")
    }
  }

  function downloadOwnerManifest(manifest:Record<string,unknown>,filename:string){
    const blob=new Blob([JSON.stringify(manifest,null,2)],{type:"application/json"})
    const url=URL.createObjectURL(blob)
    const anchor=document.createElement("a")
    anchor.href=url
    anchor.download=filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  async function exportOwnedPacs(){
    if(ownerLifecycleBusy)return
    setOwnerLifecycleBusy(true);setOwnerLifecycleNotice("Preparing your portable PAC package…")
    try{
      const response=await fetch("/api/my-environment-owner-lifecycle",{
        method:"POST",headers:{"content-type":"application/json","accept":"application/json"},
        body:JSON.stringify({action:"export"})
      })
      const body=await response.json() as OwnerLifecyclePayload
      if(!response.ok||body.standing!=="export_ready"||!body.manifest||!body.receipt_key)
        throw new Error(body.message||"Your PAC package could not be prepared.")
      setOwnerExportReceipt(body.receipt_key)
      downloadOwnerManifest(body.manifest,"my-env-owned-pacs.json")
      setOwnerLifecycleNotice("Portable package prepared. Ownership and lineage remain intact.")
      await refreshOwnerLifecycle()
    }catch(error){setOwnerLifecycleNotice(error instanceof Error?error.message:"Your PAC package could not be prepared.")}
    finally{setOwnerLifecycleBusy(false)}
  }

  async function terminateMyEnv(){
    if(ownerLifecycleBusy)return
    if(ownerTerminationText!=="TERMINATE MY ENVIRONMENT"){
      setOwnerLifecycleNotice("Type TERMINATE MY ENVIRONMENT exactly to continue.")
      return
    }
    if(!ownerTerminationHistoryAck||!ownerTerminationReentryAck){
      setOwnerLifecycleNotice("Confirm both termination effects before continuing.")
      return
    }
    if(ownerTerminationDisposition==="portable_export"&&!ownerExportReceipt){
      setOwnerLifecycleNotice("Export your owned PAC package before terminating with the export option.")
      return
    }
    setOwnerLifecycleBusy(true);setOwnerLifecycleNotice("Terminating this My Env…")
    try{
      const response=await fetch("/api/my-environment-owner-lifecycle",{
        method:"POST",headers:{"content-type":"application/json","accept":"application/json"},
        body:JSON.stringify({
          action:"terminate",
          disposition:ownerTerminationDisposition,
          portability_receipt_key:ownerTerminationDisposition==="portable_export"?ownerExportReceipt:null,
          confirmation:ownerTerminationText,
          understands_history_preserved:true,
          understands_reentry_required:true
        })
      })
      const body=await response.json() as OwnerLifecyclePayload
      if(!response.ok||body.standing!=="terminated")throw new Error(body.message||"Termination was held.")
      if(body.terminal_manifest)downloadOwnerManifest(body.terminal_manifest,"my-env-terminal-manifest.json")
      setOwnerLifecycleNotice("My Env terminated. Active participation and passage are closed.")
      window.setTimeout(()=>window.location.assign("https://c3field.online/"),250)
    }catch(error){setOwnerLifecycleNotice(error instanceof Error?error.message:"Termination was held.")}
    finally{setOwnerLifecycleBusy(false)}
  }

  async function refreshCanCom(threadKey=""){
    try{
      const url=threadKey?"/api/my-environment-cancom-workspace?thread_key="+encodeURIComponent(threadKey):"/api/my-environment-cancom-workspace"
      const response=await fetch(url,{headers:{accept:"application/json"}})
      const body=await response.json() as CanComWorkspacePayload
      if(!response.ok||body.standing!=="resolved")throw new Error(body.message||"CanCom did not resolve.")
      setCancomThreads(body.threads||[])
      setCancomSignature(body.signature||null)
      if(body.contacts)setDirectoryContacts(body.contacts)
      if(threadKey){
        setCancomSelectedThread(threadKey)
        setCancomMessages(body.messages||[])
      }
    }catch(error){setCancomNotice(error instanceof Error?error.message:"CanCom did not resolve.")}
  }

  function openContactInCanCom(contact:DirectoryContact,threadKey=""){
    const initiativeKey=text(contact.metadata?.initiative_key)
    const relationshipKey=text(contact.metadata?.relationship_key)
    const participantProjection=contact.source_class==="active_my_env_participant_projection"&&!!relationshipKey
    const initiativeProjection=contact.source_class==="initiative_participant_projection"&&!!initiativeKey
    setCancomTo(contact.email)
    setCancomDisplayName(contact.display_name||"")
    setCancomOrganization(contact.organization||"")
    setCancomSubject("")
    setCancomBody("")
    setCancomWorkContextType(participantProjection?"participant":initiativeProjection?"initiative":"")
    setCancomWorkContextKey(participantProjection?relationshipKey:initiativeProjection?initiativeKey:"")
    setCancomComposeThread(threadKey)
    setCancomNotice(participantProjection
      ?"Active My Env participant loaded. Compose and review the full CanCom before sending."
      :"Contact loaded. Compose and review the full CanCom before sending.")
    setActivePanel("primitive:cancom_workspace")
  }

  function openPipelineRecordInCanCom(record:Record<string,unknown>){
    setCancomTo(text(record.email))
    setCancomDisplayName(text(record.display_name))
    setCancomOrganization(text(record.organization))
    setCancomSubject(text(record.email_subject))
    setCancomBody(text(record.email_body))
    setCancomWorkContextType("pipeline")
    setCancomWorkContextKey(text(record.context_key,text(record.funding_opportunity,"pipeline")))
    setCancomComposeThread("")
    setCancomNotice("Work context loaded. Review the complete message and signature before sending.")
    setActivePanel("primitive:cancom_workspace")
  }

  async function saveDirectoryContact(event:FormEvent){
    event.preventDefault()
    if(!directoryEmail.trim()||directoryBusy)return
    setDirectoryBusy(true);setDirectoryNotice("")
    try{
      const response=await fetch("/api/my-environment-directory",{
        method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({action:"upsert",email:directoryEmail.trim(),display_name:directoryName.trim(),organization:directoryOrganization.trim(),phone:directoryPhone.trim()})
      })
      const body=await response.json() as DirectoryPayload
      if(!response.ok||body.standing!=="resolved"||!body.contact)throw new Error(body.message||"The contact could not be saved.")
      setDirectoryName("");setDirectoryOrganization("");setDirectoryEmail("");setDirectoryPhone("")
      setDirectoryNotice("Saved to your My Env Directory.")
      await refreshDirectory()
    }catch(error){setDirectoryNotice(error instanceof Error?error.message:"The contact could not be saved.")}
    finally{setDirectoryBusy(false)}
  }

  async function loadCanComThread(thread:CanComThread){
    setCancomNotice("")
    await refreshCanCom(thread.thread_key)
    try{
      await fetch("/api/my-environment-cancom-workspace",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"mark_read",thread_key:thread.thread_key})})
      setCancomThreads(current=>current.map(item=>item.thread_key===thread.thread_key?{...item,unread_count:0}:item))
    }catch{}
  }

  function replyToCanComThread(thread:CanComThread){
    const contact=thread.contact
    if(!contact?.email){setCancomNotice("This thread does not resolve a Directory email.");return}
    setCancomTo(contact.email)
    setCancomDisplayName(contact.display_name||"")
    setCancomOrganization(contact.organization||"")
    setCancomSubject(thread.thread_subject?.toLowerCase().startsWith("re:")?thread.thread_subject:"Re: "+(thread.thread_subject||""))
    setCancomBody("")
    setCancomWorkContextType(thread.work_context_type||"")
    setCancomWorkContextKey(thread.work_context_key||"")
    setCancomComposeThread(thread.thread_key)
    setCancomNotice("Reply context loaded. Review before sending.")
  }

  async function sendCanCom(event:FormEvent){
    event.preventDefault()
    if(!cancomTo.trim()||!cancomSubject.trim()||!cancomBody.trim()||cancomBusy)return
    setCancomBusy(true);setCancomNotice("Sending through CanCom…");setCancomDecision(null)
    const requestKey=crypto.randomUUID()
    try{
      const response=await fetch("/api/my-environment-cancom-email",{
        method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({
          action:"send",to:cancomTo.trim(),subject:cancomSubject.trim(),text:cancomBody.trim(),
          display_name:cancomDisplayName.trim(),organization:cancomOrganization.trim(),
          work_context_type:cancomWorkContextType||null,work_context_key:cancomWorkContextKey||null,
          thread_key:cancomComposeThread||null,request_key:requestKey
        })
      })
      const result=await readCanComEmailResponse(response,requestKey) as Record<string,unknown>&{ok?:boolean;standing?:string;message?:string;thread_key?:string}
      setCancomDecision(result)
      if(!response.ok||!result.ok)throw new Error(result.message||result.standing||"CanCom held the message.")
      setCancomNotice("Sent. Provider receipt returned to CURRENT and the contact is in Directory.")
      setCancomBody("")
      setCancomComposeThread(result.thread_key||cancomComposeThread)
      await Promise.all([refreshDirectory(),refreshCanCom(result.thread_key||"")])
    }catch(error){setCancomNotice(error instanceof Error?error.message:"CanCom could not send the message.")}
    finally{setCancomBusy(false)}
  }

  useEffect(()=>{
    if(state!=="ready")return
    void refreshDirectory()
    void refreshCanCom()
  },[state])

  async function ensureRegisteredCanComDevice(){
    try{
      let identity=cancomDeviceRef.current||await ensureCanComDeviceIdentity(deviceOwnerScope.current)
      const register=async(i:CanComDeviceIdentity)=>{
        const response=await fetch('/api/my-environment-connections',{method:'POST',headers:{'content-type':'application/json','accept':'application/json'},body:JSON.stringify({action:'register_e2ee_device',device_key:i.deviceKey,encryption_public_key:i.encryptionPublicKey,signing_public_key:i.signingPublicKey})});
        return {response,body:await response.json().catch(()=>null) as {ok?:boolean;standing?:string;reason?:string}|null}
      }
      let receipt=await register(identity)
      if(receipt.body?.reason==='device_key_conflict'&&deviceOwnerScope.current!=='primary'){
        identity=await ensureCanComDeviceIdentity(deviceOwnerScope.current,{fresh:true});receipt=await register(identity)
      }
      if(!receipt.response.ok||!receipt.body?.ok)throw Error(receipt.body?.reason||receipt.body?.standing||'secure_device_registration_held')
      if(deviceOwnerScope.current!=='primary'){
        const retained=await retainCanComDeviceIdentity(identity,deviceOwnerScope.current)
        if(retained.deviceKey!==identity.deviceKey){identity=retained;receipt=await register(identity);if(!receipt.response.ok||!receipt.body?.ok)throw Error('retained_device_owner_not_confirmed')}
      }
      cancomDeviceRef.current=identity
      setCancomE2eeStanding("ready")
      return identity
    }catch(error){
      setCancomE2eeStanding("held")
      throw error
    }
  }

  async function decryptConnectionMessages(connections:NativeConnection[],identity:CanComDeviceIdentity|null){
    return Promise.all(connections.map(async connection=>{
      const messages=await Promise.all((connection.messages||[]).map(async message=>{
        if(message.payload_mode!=="e2ee_ciphertext")return {...message,body:message.body||""}
        if(!identity)return {...message,body:"[Encrypted message unavailable on this device]"}
        try{
          const body=await decryptCanComMessage(message,identity)
          return {...message,body}
        }catch{
          return {...message,body:"[Encrypted message unavailable on this device]"}
        }
      }))
      return {...connection,messages}
    }))
  }

  useEffect(()=>{
    let active=true
    async function hydrateSecondary(){
      let cancomIdentity:CanComDeviceIdentity|null=null
      try{cancomIdentity=await ensureRegisteredCanComDevice()}catch{cancomIdentity=null}
      const results=await Promise.allSettled([
        fetch("/api/my-environment-primitives",{headers:{accept:"application/json"}}),
        fetch("/api/my-environment-initiatives",{headers:{accept:"application/json"}}),
        fetch("/api/my-environment-connections",{headers:{accept:"application/json"}}),
        fetch("/api/my-environment-canopy",{headers:{accept:"application/json"}}),
        fetch("/api/my-environment-profile",{headers:{accept:"application/json"}}),
        fetch("/api/my-environment-current",{headers:{accept:"application/json"}}),
        fetch("/api/my-environment-calendar",{headers:{accept:"application/json"}}),
        fetch("/api/my-environment-acquisitions",{headers:{accept:"application/json"}})
      ])
      if(!active)return
      const [componentResult,initiativeResult,connectionsResult,canopyResult,profileResult,currentResult,calendarResult,acquisitionsResult]=results
      if(componentResult.status==="fulfilled"&&componentResult.value.ok){
        const body=await componentResult.value.json() as ComponentPayload
        const resolvedComponents=body.components||body.primitives||[]
        if(active&&resolvedComponents.length){
          setRuntimeComponents([...resolvedComponents].sort((a,b)=>a.sort_order-b.sort_order))
          setContextualComponents([...(body.contextual_components||[])].sort((a,b)=>a.sort_order-b.sort_order))
          setRuntimeComponentContract(body.runtime_component_contract||"c1me_env_runtime_components_v6")
          setRuntimeNotice("")
        }
      }else if(active){
        setRuntimeNotice("This environment opened, but its EnvPAC components did not resolve.")
      }
      if(initiativeResult.status==="fulfilled"&&initiativeResult.value.ok){
        const body=await initiativeResult.value.json() as InitiativePayload
        if(active&&body.initiatives) setInitiatives(body.initiatives)
      }
      if(connectionsResult.status==="fulfilled"&&connectionsResult.value.ok){
        const body=await connectionsResult.value.json() as ConnectionsPayload
        const resolvedConnections=await decryptConnectionMessages(body.native_connections||[],cancomIdentity)
        if(active){
          setLedgerEntries(body.entries||[])
          setNativeConnections(resolvedConnections)
          setInitiativeConnections(body.initiative_connections||[])
          setPublicationNotifications(body.publication_notifications||[])
          setSelectedConnection(current=>current||(resolvedConnections[0]?.connection_key||""))
        }
      }
      if(canopyResult.status==="fulfilled"&&canopyResult.value.ok){
        const body=await canopyResult.value.json() as CanopyPayload
        if(active){
          setCanopy(body.references||[])
          setCanopyLoaded(true)
        }
      }else if(active){
        setCanopyLoaded(false)
      }
      if(currentResult.status==="fulfilled"&&currentResult.value.ok){
        const body=await currentResult.value.json() as CurrentPayload
        if(active){setCurrentTokens(body.tokens||[]);setCurrentLoaded(true)}
      }else if(active){
        setCurrentLoaded(false)
      }
      if(calendarResult.status==="fulfilled"&&calendarResult.value.ok){
        const body=await calendarResult.value.json() as CalendarPayload
        if(active){setCalendarEvents(body.events||[]);setCalendarLoaded(true)}
      }else if(active){
        setCalendarLoaded(false)
      }
      if(acquisitionsResult.status==="fulfilled"&&acquisitionsResult.value.ok){
        const body=await acquisitionsResult.value.json() as AcquisitionsPayload
        if(active){setAcquisitionProperties(body.properties||[]);setAcquisitionResolutions(body.resolutions||[]);setAcquisitionDirectory(body.directory||[]);setAcquisitionsLoaded(true)}
      }else if(active){
        setAcquisitionsLoaded(false)
      }
      if(profileResult.status==="fulfilled"&&profileResult.value.ok){
        const body=await profileResult.value.json() as ProfileIntakePayload
        if(active&&body.contract?.pac_type==="ProfilePAC"){
          setProfileContract(body.contract)
          body.contract.questions.find(question=>question.key==="profile.visibility_scope")
        }
      }
    }
    async function run(){
      try{
        const params=new URLSearchParams(location.hash.slice(1))
        const claim=params.get("claim")
        if(claim){
          setState("claiming")
          const claimResponse=await fetch("/api/my-environment-claim",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({claim})})
          if(!claimResponse.ok) throw new Error("claim")
          history.replaceState(null,"",location.pathname)
        }
        setState("loading")
        const response=await fetch("/api/my-environment",{headers:{accept:"application/json"}})
        const body=await response.json() as EnvPayload
        if(!active)return
        if(!response.ok||body.standing!=="environment_ready"||!body.environment||!body.envpac){
          setMessage(response.status===401&&body.standing==="environment_claim_required"
            ?"This browser has not carried its existing c3Field session onto the canonical My Environment host yet."
            :"Your environment is not available from this browser yet.")
          setState("held")
          return
        }
        deviceOwnerScope.current="owner:"+body.envpac.envpac_key
        setData(body)
        setProfileTruth(body.envpac.profile_pac||null)
        setProfileLoaded(true)
        setProfilePresentationAsset(body.presentation?.opening_visual_asset_key||"")
        document.title=body.owner?.display_name?body.owner.display_name+" | My Environment | c3 Community Partners":"My Environment | c3 Community Partners"
        setState(claim&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches?"intro":"ready")
        void hydrateSecondary()
      }catch{
        if(active){setMessage("Your environment link is unavailable or has expired.");setState("held")}
      }
    }
    document.title="My Environment | c3 Community Partners"
    void run()
    return()=>{active=false}
  },[])

  useEffect(()=>{
    if(!activePanel)return
    const onKeyDown=(event:KeyboardEvent)=>{
      if(event.key==="Escape")setActivePanel(null)
    }
    window.addEventListener("keydown",onKeyDown)
    return()=>window.removeEventListener("keydown",onKeyDown)
  },[activePanel])

  useEffect(()=>{
    if(activePanel!=="primitive:chazz"||chazzLoaded)return
    let active=true
    async function loadChazz(){
      setChazzNotice("")
      try{
        const response=await fetch("/api/my-environment-chazz",{headers:{accept:"application/json"}})
        const body=await readChazzJson(response)
        if(!active)return
        if(response.ok&&body.standing==="ACT"){
          setChazzMessages(body.messages||[])
        }else{
          setChazzNotice(body.reason||"Chazz is held in this environment.")
        }
      }catch{
        if(active)setChazzNotice("Chazz could not resolve from this environment.")
      }finally{
        if(active)setChazzLoaded(true)
      }
    }
    void loadChazz()
    return()=>{active=false}
  },[activePanel,chazzLoaded])

  async function addLedgerEntry(event:FormEvent){
    event.preventDefault()
    if(!ledgerBody.trim())return
    setLedgerBusy(true);setLedgerNotice("")
    try{
      const response=await fetch("/api/my-environment-connections",{
        method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({entry_type:ledgerType,body:ledgerBody.trim()})
      })
      const body=await response.json() as {ok?:boolean;entry?:LedgerEntry;standing?:string;reason?:string}
      if(!response.ok||!body.ok||!body.entry)throw new Error(body.reason||body.standing||"The ledger entry could not be recorded.")
      setLedgerEntries(current=>[body.entry!,...current]);setLedgerBody("");setLedgerNotice("Added to your Ledger.")
    }catch(error){setLedgerNotice(error instanceof Error?error.message:"The ledger entry could not be recorded.")}
    finally{setLedgerBusy(false)}
  }

  async function begin47pctConnection(){
    if(initiativeConnectionBusy)return
    setInitiativeConnectionBusy(true)
    setInitiativeConnectionNotice("")
    try{
      const response=await fetch("/api/my-environment-initiative-connect",{
        method:"POST",
        headers:{"content-type":"application/json","accept":"application/json"},
        body:JSON.stringify({initiative_key:"47pct"})
      })
      const body=await response.json().catch(()=>null) as {ok?:boolean;standing?:string;reason?:string;acknowledgment_url?:string}|null
      if(!response.ok||!body?.ok)throw new Error(body?.reason||body?.standing||"The 4.7% passage could not be prepared.")
      if(body.standing==="initiative_connection_active"){
        setInitiativeConnectionNotice("4.7% is already connected to this environment.")
        return
      }
      if(body.standing!=="322_acknowledgment_required"||typeof body.acknowledgment_url!=="string")
        throw new Error("The 4.7% acknowledgment passage did not resolve.")
      const next=new URL(body.acknowledgment_url,location.origin)
      if(next.origin!=="https://c3field.online"||next.pathname!=="/api/c3-community-connect-acknowledge"||!next.hash.startsWith("#ticket="))
        throw new Error("The 4.7% acknowledgment route did not resolve.")
      location.assign(next.href)
    }catch(error){
      setInitiativeConnectionNotice(error instanceof Error?error.message:"The 4.7% passage could not be prepared.")
    }finally{
      setInitiativeConnectionBusy(false)
    }
  }

  async function sendNativeMessage(event:FormEvent){
    event.preventDefault()
    const plaintext=connectionMessage.trim()
    if(!selectedConnection||!plaintext)return
    setConnectionBusy(true);setConnectionNotice("")
    try{
      let confirmed:ConnectionMessage;
      if(data?.provider_authenticated&&nativeSend.current.snapshot()){
        confirmed=await nativeSend.current.retry();setMessagePending(false);
      }else{
      const identity=cancomDeviceRef.current||await ensureRegisteredCanComDevice()
      const deviceResponse=await fetch("/api/my-environment-connections",{
        method:"POST",headers:{"content-type":"application/json","accept":"application/json"},
        body:JSON.stringify({action:"resolve_e2ee_devices",connection_key:selectedConnection})
      })
      const deviceBody=await deviceResponse.json().catch(()=>null) as {ok?:boolean;standing?:string;reason?:string;devices?:CanComDeviceBundle[]}|null
      if(!deviceResponse.ok||!deviceBody?.ok)
        throw new Error(deviceBody?.reason||deviceBody?.standing||"secure_device_resolution_held")
      const devices=deviceBody.devices||[]
      if(!devices.some(device=>device.participant_role==="peer"))
        throw new Error("recipient_secure_device_unavailable")

      const packet=await encryptCanComMessage({
        connectionKey:selectedConnection,
        messageType:connectionMessageType,
        plaintext,
        identity,
        devices
      })
      if(data?.provider_authenticated){
        confirmed=await nativeSend.current.send({connection_key:selectedConnection,message_type:connectionMessageType,...packet});
        setMessagePending(false);
      }else{
        const response=await fetch('/api/my-environment-connections',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'send_e2ee_message',connection_key:selectedConnection,message_type:connectionMessageType,...packet})});
        const body=await response.json();if(!response.ok||!body.ok||!body.message)throw Error(body.reason||'encrypted_message_not_confirmed');confirmed=body.message;
      }
      }
      const localMessage:ConnectionMessage={...confirmed,body:plaintext,payload_mode:"e2ee_ciphertext"}
      setNativeConnections(current=>current.map(connection=>connection.connection_key===selectedConnection
        ?{...connection,messages:[...connection.messages.filter(m=>m.message_key!==localMessage.message_key),localMessage]}:connection))
      setConnectionMessage("")
      setConnectionNotice("Encrypted end to end and sent through this connection.")
    }catch(error){
      setMessagePending(!!nativeSend.current.snapshot());
      const reason=error instanceof Error?error.message:"The encrypted message could not be sent."
      setConnectionNotice(reason==="recipient_secure_device_unavailable"
        ?"Secure messaging is waiting for the connected environment to open My Env on an E2EE-capable device."
        :reason)
    }finally{setConnectionBusy(false)}
  }

  async function addCanopyReference(event:FormEvent){
    event.preventDefault();if(canopyBusy||canopyPending)return;setCanopyNotice("")
    if(data?.provider_authenticated){
      setCanopyBusy(true)
      try{setCanopy(await nativeCanopy.current.save({surface_label:canopySurface,display_label:canopyLabel||null,external_url:canopyUrl,handle:canopyHandle||null,sort_order:canopyEditing?.sort_order??canopy.length},canopyEditing));setCanopySurface("");setCanopyLabel("");setCanopyUrl("");setCanopyHandle("");setCanopyEditing(null);setCanopyNotice("Saved in your Canopy. No external account access or Registry standing was created.")}
      catch(error){setCanopyPending(Boolean(nativeCanopy.current.snapshot()));setCanopyNotice(nativeCanopy.current.snapshot()?"Save response uncertain. Retry the same request or reopen saved references.":error instanceof Error?error.message:"Canopy could not be saved.")}
      finally{setCanopyBusy(false)}
      return
    }
    try{
      const response=await fetch("/api/my-environment-canopy",{
        method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({action:"add",surface_label:canopySurface,display_label:canopyLabel||null,external_url:canopyUrl,handle:canopyHandle||null,sort_order:canopy.length})
      })
      const body=await response.json() as {standing?:string;reference?:CanopyReference;message?:string}
      if(!response.ok||!body.reference)throw new Error(body.message||body.standing||"The Canopy reference could not be added.")
      setCanopy(current=>[...current,body.reference!]);setCanopySurface("");setCanopyLabel("");setCanopyUrl("");setCanopyHandle("");setCanopyNotice("Added to My Canopy.")
    }catch(error){setCanopyNotice(error instanceof Error?error.message:"The Canopy reference could not be added.")}
  }

  async function removeCanopyReference(referenceKey:string){
    if(canopyBusy||canopyPending)return
    setCanopyNotice("")
    if(data?.provider_authenticated){
      const reference=canopy.find(r=>r.reference_key===referenceKey);if(!reference)return
      setCanopyBusy(true)
      try{setCanopy(await nativeCanopy.current.remove(reference));setCanopyNotice("Removed from your Canopy. Earlier evidence is retained.")}
      catch{setCanopyPending(Boolean(nativeCanopy.current.snapshot()));setCanopyNotice("Removal response uncertain. Retry the same request or reopen saved references.")}
      finally{setCanopyBusy(false)}
      return
    }
    try{
      const response=await fetch("/api/my-environment-canopy",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"remove",reference_key:referenceKey})})
      if(!response.ok)throw new Error("The Canopy reference could not be removed.")
      setCanopy(current=>current.filter(reference=>reference.reference_key!==referenceKey))
    }catch(error){setCanopyNotice(error instanceof Error?error.message:"The Canopy reference could not be removed.")}
  }

  async function resolveCanopyPending(reopen=false){
    if(canopyBusy)return;setCanopyBusy(true)
    try{setCanopy(reopen?await nativeCanopy.current.reopen():await nativeCanopy.current.retry());setCanopyPending(false);setCanopyEditing(null);setCanopySurface("");setCanopyLabel("");setCanopyUrl("");setCanopyHandle("");setCanopyNotice(reopen?"Reopened saved references. The uncertain draft has been discarded.":"Exact Canopy request confirmed.")}
    catch{setCanopyNotice("The recorded Canopy could not be confirmed. The exact request is retained.")}
    finally{setCanopyBusy(false)}
  }

  async function savePresentation(event:FormEvent){
    event.preventDefault();setProfileNotice("")
    if(!data?.presentation?.owner_changeable){setProfileNotice("This EnvPAC presentation is not owner-changeable.");return}
    try{
      const response=await fetch("/api/my-environment-presentation",{
        method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({opening_visual_asset_key:profilePresentationAsset.trim()})
      })
      const body=await response.json() as {ok?:boolean;standing?:string;reason?:string;presentation?:EnvPayload["presentation"]}
      if(!response.ok||!body.ok||!body.presentation)throw new Error(body.reason||body.standing||"Environment presentation could not be updated.")
      setData(current=>current?{...current,presentation:body.presentation||null}:current)
      setProfileNotice("Environment presentation updated in this EnvPAC.")
    }catch(error){setProfileNotice(error instanceof Error?error.message:"Environment presentation could not be updated.")}
  }

  async function prepareInvite(event:FormEvent){
    event.preventDefault();if(inviteBusy)return;setInviteNotice("")
    if(data?.provider_authenticated){
      setInviteBusy(true)
      try{
        const result=invitePending?await nativeInvite.current.retry():await nativeInvite.current.prepare(inviteMessage.trim())
        setInviteCopy(result?.copy_text||"");setInvitePending(false);setInviteNotice(result?"Personal invitation ready to copy. It has not been sent.":"Invitation withdrawn. Earlier evidence is retained.")
      }catch{setInvitePending(Boolean(nativeInvite.current.snapshot().pending));setInviteNotice("The response is uncertain. Retry the same request before preparing another invitation.")}
      finally{setInviteBusy(false)}
      return
    }
    setInviteCopy("")
    try{
      const response=await fetch("/api/my-environment-invite",{
        method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({message:inviteMessage,...(inviteInitiative?{source_initiative_key:inviteInitiative}:{})})
      })
      const body=await response.json() as {ok?:boolean;public_url?:string;copy_text?:string;standing?:string;reason?:string}
      if(!response.ok||!body.ok||!body.public_url||!body.copy_text)throw new Error(body.reason||body.standing||"The invitation could not be prepared.")
      setInviteCopy(body.copy_text);setInviteNotice("Personalized invitation ready to copy.")
    }catch(error){setInviteNotice(error instanceof Error?error.message:"The invitation could not be prepared.")}
  }

  async function withdrawPreparedInvite(){
    if(inviteBusy||invitePending)return
    setInviteBusy(true)
    try{await nativeInvite.current.withdraw();setInviteCopy("");setInviteNotice("Invitation withdrawn. Earlier evidence is retained.")}
    catch{setInvitePending(Boolean(nativeInvite.current.snapshot().pending));setInviteCopy("");setInviteNotice("Withdrawal response uncertain. Retry the same request before copying or preparing an invitation.")}
    finally{setInviteBusy(false)}
  }

  async function copyPreparedInvite(){
    if(!inviteCopy)return
    try{
      if(navigator.clipboard?.writeText){
        await navigator.clipboard.writeText(inviteCopy)
      }else{
        const field=document.createElement("textarea")
        field.value=inviteCopy
        field.setAttribute("readonly","")
        field.style.position="fixed"
        field.style.opacity="0"
        document.body.appendChild(field)
        field.select()
        const copied=document.execCommand("copy")
        field.remove()
        if(!copied)throw new Error("copy_unavailable")
      }
      setInviteNotice("Invitation copied. Send it in the channel you choose.")
    }catch{
      setInviteNotice("Copy was unavailable. Select the prepared invitation text and copy it manually.")
    }
  }

  async function sendChazz(event:FormEvent){
    event.preventDefault()
    const message=chazzInput.trim()
    if(!message||chazzBusy)return
    setChazzBusy(true);setChazzNotice("");setChazzInput("")
    setChazzMessages(current=>[...current,{role:"user",text:message}])
    try{
      const response=await fetch("/api/my-environment-chazz",{
        method:"POST",
        headers:{"content-type":"application/json"},
        body:JSON.stringify({message})
      })
      const body=await readChazzJson(response)
      if(!response.ok||body.standing!=="ACT"||!body.message)throw new Error(body.reason||"Chazz did not resolve this turn.")
      setChazzMessages(current=>[...current,{role:"assistant",text:body.message!}])
    }catch(error){
      setChazzNotice(error instanceof Error?error.message:"Chazz did not resolve this turn.")
    }finally{
      setChazzBusy(false)
    }
  }

  function sendPipelineRecordToCalendar(record:Record<string,unknown>){
    const organization=text(record.organization,text(record.display_name,"Relationship"))
    const contact=text(record.display_name)
    setCalendarTitle((contact?contact+" · ":"")+organization+" discovery")
    setCalendarType("encounter")
    setCalendarRelationship(text(record.relationship_key))
    setCalendarContextType("pipeline")
    setCalendarContextKey("measures_registry_nec_cohort")
    setCalendarNotes([
      "NEC / Measures Pipeline",
      text(record.signal)?("Signal: "+text(record.signal)):"",
      "Pipeline stage: "+text(record.stage,"CONNECT"),
      "Observed problem: "+text(record.observed_problem,"Not yet established")
    ].filter(Boolean).join("\n"))
    setCalendarNotice("Pipeline context loaded. Add the confirmed date and time, then save it to your c3 Calendar.")
    setActivePanel("primitive:calendar")
  }

  async function createCalendarEvent(event:FormEvent){
    event.preventDefault()
    if(!calendarTitle.trim()||!calendarStart||!calendarEnd)return
    setCalendarBusy(true);setCalendarNotice("")
    try{
      const response=await fetch("/api/my-environment-calendar",{
        method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({
          action:"create",title:calendarTitle.trim(),event_type:calendarType,
          start_at:new Date(calendarStart).toISOString(),end_at:new Date(calendarEnd).toISOString(),
          timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"America/Chicago",
          related_relationship_key:calendarRelationship.trim()||null,
          related_context_type:calendarContextType||null,
          related_context_key:calendarContextKey||null,
          location_text:calendarLocation.trim()||null,notes:calendarNotes.trim()||null
        })
      })
      const body=await response.json() as {ok?:boolean;event?:CalendarEvent;message?:string;standing?:string}
      if(!response.ok||!body.ok||!body.event)throw new Error(body.message||body.standing||"The event could not be created.")
      setCalendarEvents(current=>[...current,body.event!].sort((a,b)=>new Date(a.start_at).getTime()-new Date(b.start_at).getTime()))
      setCalendarTitle("");setCalendarStart("");setCalendarEnd("");setCalendarLocation("");setCalendarNotes("");setCalendarRelationship("");setCalendarContextType("");setCalendarContextKey("")
      setCalendarNotice("Added to your c3 Calendar.")
    }catch(error){setCalendarNotice(error instanceof Error?error.message:"The event could not be created.")}
    finally{setCalendarBusy(false)}
  }

  async function calendarAction(eventKey:string,action:"complete"|"cancel"|"prepare_google_projection"){
    setCalendarNotice("")
    try{
      const response=await fetch("/api/my-environment-calendar",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action,event_key:eventKey})})
      const body=await response.json() as {ok?:boolean;google_url?:string;message?:string;standing?:string}
      if(!response.ok||!body.ok)throw new Error(body.message||body.standing||"The calendar action could not be completed.")
      if(action==="prepare_google_projection"&&body.google_url){
        setCalendarEvents(current=>current.map(item=>item.event_key===eventKey?{...item,external_projection_state:"prepared",google_event_url:body.google_url}:item))
        window.open(body.google_url,"_blank","noopener,noreferrer")
        setCalendarNotice("Google projection prepared from the c3 event. c3 remains the calendar authority.")
        return
      }
      if(action==="cancel")setCalendarEvents(current=>current.filter(item=>item.event_key!==eventKey))
      if(action==="complete")setCalendarEvents(current=>current.map(item=>item.event_key===eventKey?{...item,event_state:"completed"}:item))
    }catch(error){setCalendarNotice(error instanceof Error?error.message:"The calendar action could not be completed.")}
  }

  async function resolveAcquisition(property:AcquisitionProperty,resolvedStanding:string){
    const reason=window.prompt("Resolution / evidence for this standing change:")
    if(reason===null)return
    const nextAction=window.prompt("Next action:")||""
    setAcquisitionNotice("")
    try{
      const response=await fetch("/api/my-environment-acquisitions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({
        action:"resolve",property_key:property.property_key,resolved_standing:resolvedStanding,
        resolution_reason:reason,next_action:nextAction,next_action_owner:"op044"
      })})
      const body=await response.json() as {ok?:boolean;standing?:string;reason?:string;resolution?:AcquisitionResolution;property?:AcquisitionProperty}
      if(!response.ok||!body.ok)throw new Error(body.reason||body.standing||"Resolution could not be recorded.")
      if(body.property)setAcquisitionProperties(current=>current.map(item=>item.property_key===property.property_key?{...item,...body.property}:item))
      if(body.resolution)setAcquisitionResolutions(current=>[body.resolution!,...current])
      setAcquisitionNotice("Resolution persisted to PropPac.")
    }catch(error){setAcquisitionNotice(error instanceof Error?error.message:"Resolution could not be recorded.")}
  }

  function renderComponent(primitive:RuntimeComponent){
    if(primitive.renderer_key==="c1me.acquisitions"){
      const gerron=acquisitionDirectory.find(item=>item.primary_email.toLowerCase()==="gerron@paragonparcels.com")
      return <section key={primitive.primitive_key} className="myenv-connections-thread">
        <div className="myenv-thread-heading">
          <p className="myenv-kicker">PROPPAC · OPERATOR LIFECYCLE</p>
          <h2>{primitive.display_label}</h2>
          <p>Work Property → Contact → Encounter → Evidence → Resolution → Standing → Next Action here. Commons and MDM remain explicit relations; neither receives property custody from this surface.</p>
        </div>
        {!acquisitionsLoaded&&<p className="myenv-runtime-warning">Acquisition authority could not be resolved from this session.</p>}
        {gerron&&<article>
          <div><span>DIRECTORY · ACQUISITION DISCOVERY</span></div>
          <h3>{gerron.display_name} · {gerron.organization}</h3>
          <p>{gerron.primary_email} · {gerron.relationship_standing.replace(/_/g," ")}</p>
          <small>Directory relation only. Not a property contact and no standing is inferred from the email coordinate.</small>
        </article>}
        <div className="myenv-thread-entries">
          {publicationNotifications.map(notification=><article key={notification.notification_key} className={notification.standing==="unread"?"myenv-publication-notice is-unread":"myenv-publication-notice"}>
            <div><span>{notification.standing==="unread"?"new update":"update"}</span><time>{new Date(notification.published_at).toLocaleString()}</time></div>
            <h3>{notification.title}</h3>
            {notification.summary&&<p>{notification.summary}</p>}
            <button type="button" onClick={async()=>{
              if(notification.standing==="unread"){
                await fetch("/api/my-environment-connections",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"mark_publication_notification_read",notification_key:notification.notification_key})})
                setPublicationNotifications(rows=>rows.map(row=>row.notification_key===notification.notification_key?{...row,standing:"read",read_at:new Date().toISOString()}:row))
              }
              const initiative=initiatives.find(item=>item.initiative_key===notification.initiative_key)
              const c2=initiative?.components.find(component=>component.renderer_key==="initiative.c2_entry")
              const href=typeof c2?.config?.href==="string"?c2.config.href:"/c2/47pct"
              window.location.assign(href)
            }}>OPEN 4.7%</button>
          </article>)}
          {acquisitionsLoaded&&acquisitionProperties.length===0&&<p className="myenv-relations-empty">PropPac is active; no acquisition records are currently resolved.</p>}
          {acquisitionProperties.map(property=>{
            const latest=acquisitionResolutions.find(item=>item.property_key===property.property_key)
            return <article key={property.property_key}>
              <div><span>{property.lane} · P{property.priority}</span><span>{property.acquisition_standing.replace(/_/g," ")}</span></div>
              <h3>{property.display_name}</h3>
              <p>{property.city}, {property.county} County{property.asking_price?(" · $"+Number(property.asking_price).toLocaleString()):""}{property.acreage?(" · "+property.acreage+" ac"):""}</p>
              {property.property_setup&&<p>{property.property_setup}</p>}
              <p><strong>OZ:</strong> {property.oz_status.replace(/_/g," ")} · <strong>Structure:</strong> {property.structure_signal.replace(/_/g," ")}</p>
              {property.leverage_signal&&<p><strong>Leverage:</strong> {property.leverage_signal}</p>}
              {latest&&<p><strong>Next:</strong> {latest.next_action||latest.resolution_reason}</p>}
              <div className="myenv-chazz-compose-actions">
                {["contact","discovery","diligence","structure","offer","held","dnr"].map(standing=><button key={standing} type="button" onClick={()=>void resolveAcquisition(property,standing)}>{standing.toUpperCase()}</button>)}
              </div>
            </article>
          })}
        </div>
        {acquisitionNotice&&<p className="myenv-initiative-notice" role="status">{acquisitionNotice}</p>}
      </section>
    }
    if(primitive.renderer_key==="c1me.operations"){
      return <OperationsPanel key={primitive.primitive_key}/>
    }
    if(primitive.renderer_key==="c1me.current"){
      return <section key={primitive.primitive_key} className="myenv-connections-thread">
        <div className="myenv-thread-heading">
          <p className="myenv-kicker">RETAINED RELATIONAL ENVIRONMENT TOKEN</p>
          <h2>CURRENT</h2>
          <p>CURRENT retains qualifying relational value from this environment. It is distinct from current state and creates no score, money, ownership, or authority.</p>
        </div>
        {!currentLoaded&&<p className="myenv-runtime-warning">CURRENT could not be resolved from this session.</p>}
        {currentLoaded&&currentTokens.length===0&&<p className="myenv-relations-empty">No relational value has been retained yet. The field begins dark.</p>}
        <div className="myenv-thread-entries">
          {currentTokens.map(token=><article key={token.current_token_key}>
            <div><span>{token.token_class.replace(/_/g," ")}</span><time>{new Date(token.retained_at).toLocaleString()}</time></div>
            <h3>{token.token_class==="initiative"?text(token.metadata?.initiative_key,"Initiative relation"):"Retained relation"}</h3>
            <p>{token.relation_standing==="active"?"Relation presently active.":"Relation retained · present effect "+token.relation_standing+"."}</p>
          </article>)}
        </div>
      </section>
    }
    if(primitive.renderer_key==="c1me.chazz"){
      return <section key={primitive.primitive_key} className="myenv-connections-thread myenv-chazz">
        <div className="myenv-thread-heading">
          <p className="myenv-kicker">C3OPS · CURRENT RESOLVED</p>
          <h2>{primitive.display_label}</h2>
          <p>Work with Chazz inside this environment. Conversation can resolve context and prepare work; it does not create authority.</p>
        </div>
        <div className="myenv-chazz-boundary">
          <span>CAPABILITY</span>
          <strong>conversation · CURRENT-aware reasoning</strong>
          <small>No Registry mutation, publication, distribution, messaging, payment, or external effect is granted by this runtime.</small>
        </div>
        <div className="myenv-chazz-transcript" aria-live="polite">
          {!chazzLoaded&&!chazzNotice&&<p className="myenv-relations-empty">Resolving Chazz from this EnvPAC…</p>}
          {chazzLoaded&&!chazzMessages.length&&!chazzNotice&&<article className="myenv-chazz-message myenv-chazz-message--assistant"><span>CHAZZ</span><p>CURRENT is resolved. What are we working on?</p></article>}
          {chazzMessages.map((message,index)=><article key={index} className={"myenv-chazz-message myenv-chazz-message--"+message.role}>
            <span>{message.role==="assistant"?"CHAZZ":"YOU"}</span>
            <p>{message.text}</p>
          </article>)}
          {chazzBusy&&<article className="myenv-chazz-message myenv-chazz-message--assistant myenv-chazz-thinking"><span>CHAZZ</span><p>Resolving…</p></article>}
        </div>
        {chazzNotice&&<p className="myenv-runtime-warning" role="status">{chazzNotice}</p>}
        <form className="myenv-thread-compose myenv-chazz-compose" onSubmit={sendChazz}>
          <textarea aria-label="Message Chazz" rows={3} maxLength={12000} value={chazzInput} onChange={event=>setChazzInput(event.target.value)} placeholder="Work with Chazz in this environment…" disabled={chazzBusy}/>
          <div className="myenv-chazz-compose-actions">
            <small>CURRENT → c3Ops → evidence</small>
            <button type="submit" disabled={chazzBusy||!chazzInput.trim()}>{chazzBusy?"RESOLVING…":"SEND TO CHAZZ"}</button>
          </div>
        </form>
      </section>
    }
    if(primitive.renderer_key==="c1me.personalize"){
      return <section key={primitive.primitive_key} className="myenv-connections-thread">
        <div className="myenv-thread-heading"><p className="myenv-kicker">ENVIRONMENT</p><h2>{primitive.display_label}</h2>
          <p>Your presentation resolves from this EnvPAC. Avatar is optional, not required.</p>
          {data?.presentation?.opening_visual_asset_key&&<p>Current visual: {data.presentation.opening_visual_asset_key}</p>}
        </div>
      </section>
    }
    if(primitive.renderer_key==="c1me.my_sparks")return <MySparksPanel key={primitive.primitive_key}/>
    if(primitive.renderer_key==="c1me.my_pacs"){
      const profile=profileTruth?.profile
      const profileHeld=profileTruth?.projection_standing==="held"
      return <MyPacsPanel
        key={primitive.primitive_key}
        nativeSrc={data?.provider_authenticated===true}
        initialProfile={profile||null}
        profileContract={profileContract}
        profileLoaded={profileLoaded}
        profileHeld={profileHeld}
        onProfileSaved={saved=>setProfileTruth(current=>current?{...current,profile:{...(current.profile||{}),...saved,profile_key:current.profile?.profile_key||"",profile_class:current.profile?.profile_class}}:current)}
        presentation={data?.presentation?{
          opening_visual_asset_key:data.presentation.opening_visual_asset_key,
          owner_changeable:data.presentation.owner_changeable
        }:null}
        presentationAsset={profilePresentationAsset}
        onPresentationAssetChange={setProfilePresentationAsset}
        onSavePresentation={savePresentation}
      />
    }
    if(primitive.renderer_key==="c1me.ledger"){
      return <section key={primitive.primitive_key} className="myenv-connections-thread">
        <div className="myenv-thread-heading"><p className="myenv-kicker">LEDGER</p><h2>{primitive.display_label}</h2><p>Keep private notes, introductions, opportunities, and follow-ups with your environment.</p></div>
        <div className="myenv-thread-entries">
          {ledgerEntries.length===0&&<p className="myenv-relations-empty">Your Ledger is ready.</p>}
          {ledgerEntries.slice(0,8).map(entry=><article key={entry.entry_key}><div><span>{entry.entry_type.replace(/_/g," ")}</span><time>{new Date(entry.created_at).toLocaleString()}</time></div>{entry.title&&<h3>{entry.title}</h3>}<p>{entry.body}</p></article>)}
        </div>
        <form className="myenv-thread-compose" onSubmit={addLedgerEntry}>
          <select aria-label="Ledger entry type" value={ledgerType} onChange={e=>setLedgerType(e.target.value)}>
            <option value="note">Note</option><option value="introduction">Introduction</option><option value="opportunity">Opportunity</option><option value="follow_up">Follow-up</option>
          </select>
          <textarea aria-label="Ledger note" rows={3} maxLength={5000} value={ledgerBody} onChange={e=>setLedgerBody(e.target.value)} placeholder="Add something you want to keep with your environment."/>
          <button type="submit" disabled={ledgerBusy||!ledgerBody.trim()}>ADD TO LEDGER</button>
        </form>
        {ledgerNotice&&<p className="myenv-initiative-notice" role="status">{ledgerNotice}</p>}
      </section>
    }
    if(primitive.renderer_key==="c1me.canopy"){
      return <section key={primitive.primitive_key} className="myenv-connections-thread">
        <div className="myenv-thread-heading"><p className="myenv-kicker">MY CANOPY</p><h2>{primitive.display_label}</h2><p>Owner-selected external surfaces remain environment-held and create no Registry standing.</p></div>
        <div className="myenv-thread-entries">
          {!canopyLoaded&&<p className="myenv-runtime-warning">Canopy could not be resolved from this session.</p>}
          {canopyLoaded&&canopy.length===0&&<p className="myenv-relations-empty">No Canopy references yet.</p>}
          {canopy.map(reference=><article key={reference.reference_key}><div><span>{reference.surface_label}</span></div><h3>{reference.display_label||reference.handle||reference.surface_label}</h3>{reference.handle&&<p>{reference.handle}</p>}<p><a href={reference.external_url} target="_blank" rel="noreferrer">OPEN SURFACE →</a></p>{data?.provider_authenticated&&<button type="button" disabled={canopyBusy||canopyPending} onClick={()=>{setCanopyEditing(reference);setCanopySurface(reference.surface_label);setCanopyLabel(reference.display_label||"");setCanopyUrl(reference.external_url);setCanopyHandle(reference.handle||"")}}>EDIT</button>}<button type="button" disabled={canopyBusy||canopyPending} onClick={()=>void removeCanopyReference(reference.reference_key)}>REMOVE</button></article>)}
        </div>
        <form className="myenv-thread-compose" onSubmit={addCanopyReference}><fieldset className="myenv-thread-compose" disabled={canopyBusy||canopyPending}>
          <input aria-label="Surface" maxLength={80} value={canopySurface} onChange={e=>setCanopySurface(e.target.value)} placeholder="Facebook, Instagram, LinkedIn…"/>
          <input aria-label="Display label" maxLength={120} value={canopyLabel} onChange={e=>setCanopyLabel(e.target.value)} placeholder="Display label"/>
          <input aria-label="Handle" maxLength={160} value={canopyHandle} onChange={e=>setCanopyHandle(e.target.value)} placeholder="@handle (optional)"/>
          <input aria-label="URL" maxLength={2048} value={canopyUrl} onChange={e=>setCanopyUrl(e.target.value)} placeholder="https://…"/>
          <button type="submit" disabled={!canopySurface.trim()||!canopyUrl.trim()}>{canopyEditing?"SAVE REFERENCE":"ADD TO CANOPY"}</button>
          {canopyEditing&&<button type="button" onClick={()=>{setCanopyEditing(null);setCanopySurface("");setCanopyLabel("");setCanopyUrl("");setCanopyHandle("")}}>Cancel edit</button>}
        </fieldset></form>
        {canopyPending&&<div><button disabled={canopyBusy} onClick={()=>void resolveCanopyPending()}>Retry same Canopy request</button><button disabled={canopyBusy} onClick={()=>void resolveCanopyPending(true)}>Reopen saved Canopy and discard draft</button></div>}
        {canopyNotice&&<p className="myenv-initiative-notice" role="status">{canopyNotice}</p>}
      </section>
    }
    if(primitive.renderer_key==="c1me.calendar"){
      return <section key={primitive.primitive_key} className="myenv-connections-thread">
        <div className="myenv-thread-heading">
          <p className="myenv-kicker">C3-NATIVE · PRIMARY CALENDAR</p>
          <h2>{primitive.display_label}</h2>
          <p>Schedule here first. Only events you explicitly choose are projected to Google Calendar.</p>
        </div>
        <div className="myenv-thread-entries">
          {!calendarLoaded&&<p className="myenv-runtime-warning">Calendar could not be resolved from this session.</p>}
          {calendarLoaded&&calendarEvents.length===0&&<p className="myenv-relations-empty">Your c3 Calendar is ready.</p>}
          {calendarEvents.map(item=><article key={item.event_key}>
            <div><span>{item.event_type.replace(/_/g," ")} · {item.event_state}</span><time>{new Date(item.start_at).toLocaleString()}</time></div>
            <h3>{item.title}</h3>
            <p>{new Date(item.start_at).toLocaleString()} → {new Date(item.end_at).toLocaleString()}</p>
            {item.location_text&&<p><strong>Where:</strong> {item.location_text}</p>}
            {item.notes&&<p>{item.notes}</p>}
            {item.related_relationship_key&&<p><strong>Relation:</strong> {item.related_relationship_key}</p>}
            <p><strong>Google:</strong> {item.external_projection_state==="none"?"not projected":item.external_projection_state}</p>
            <div className="myenv-chazz-compose-actions">
              {item.event_state==="scheduled"&&<button type="button" onClick={()=>void calendarAction(item.event_key,"prepare_google_projection")}>SEND TO GOOGLE</button>}
              {item.event_state==="scheduled"&&<button type="button" onClick={()=>void calendarAction(item.event_key,"complete")}>COMPLETE</button>}
              {item.event_state==="scheduled"&&<button type="button" onClick={()=>void calendarAction(item.event_key,"cancel")}>CANCEL</button>}
            </div>
          </article>)}
        </div>
        <form className="myenv-thread-compose" onSubmit={createCalendarEvent}>
          <input aria-label="Event title" maxLength={240} value={calendarTitle} onChange={e=>setCalendarTitle(e.target.value)} placeholder="Event"/>
          <select aria-label="Event type" value={calendarType} onChange={e=>setCalendarType(e.target.value)}>
            <option value="meeting">Meeting</option><option value="encounter">Encounter</option><option value="follow_up">Follow-up</option><option value="deadline">Deadline</option><option value="task">Task</option><option value="other">Other</option>
          </select>
          <label>Starts</label><input aria-label="Starts" type="datetime-local" value={calendarStart} onChange={e=>setCalendarStart(e.target.value)}/>
          <label>Ends</label><input aria-label="Ends" type="datetime-local" value={calendarEnd} onChange={e=>setCalendarEnd(e.target.value)}/>
          <input aria-label="Related relationship key" maxLength={160} value={calendarRelationship} onChange={e=>setCalendarRelationship(e.target.value)} placeholder="Relationship key (optional)"/>
          <input aria-label="Location or link" maxLength={500} value={calendarLocation} onChange={e=>setCalendarLocation(e.target.value)} placeholder="Location / link (optional)"/>
          <textarea aria-label="Event notes" rows={3} maxLength={5000} value={calendarNotes} onChange={e=>setCalendarNotes(e.target.value)} placeholder="Prep, purpose, context…"/>
          <button type="submit" disabled={calendarBusy||!calendarTitle.trim()||!calendarStart||!calendarEnd}>{calendarBusy?"ADDING…":"ADD TO C3 CALENDAR"}</button>
        </form>
        {calendarNotice&&<p className="myenv-initiative-notice" role="status">{calendarNotice}</p>}
        <p className="myenv-runtime-warning">Google is downstream only. Automatic Google Meet creation remains held until a provider executor is explicitly connected.</p>
      </section>
    }
    if(primitive.renderer_key==="c1me.discovery"){
      const config=primitive.config||{}
      const request=(config.request&&typeof config.request==="object"?config.request:{}) as Record<string,unknown>
      const candidates=Array.isArray(config.candidates)?config.candidates.filter((item):item is Record<string,unknown>=>!!item&&typeof item==="object"):[]
      return <section key={primitive.primitive_key} className="myenv-connections-thread">
        <div className="myenv-thread-heading">
          <p className="myenv-kicker">REGISTRY DISCOVERY · EVIDENCE ONLY</p>
          <h2>{primitive.display_label}</h2>
          <p>{text(config.summary,"Evidence-backed candidates surfaced for human evaluation. Registry does not recommend, certify, or create trust.")}</p>
        </div>
        <article className="myenv-initiative-card">
          <div><span>REQUEST</span><h3>{text(request.capacity,"Requested capacity")}</h3>
            <p>{[text(request.location),text(request.customer_type)].filter(Boolean).join(" · ")}</p>
          </div>
        </article>
        <div className="myenv-thread-entries">
          {candidates.map((candidate,index)=>{
            const evidence=Array.isArray(candidate.evidence)?candidate.evidence.filter((item):item is Record<string,unknown>=>!!item&&typeof item==="object"):[]
            const unknowns=Array.isArray(candidate.unknowns)?candidate.unknowns.filter((item):item is string=>typeof item==="string"):[]
            return <article key={text(candidate.candidate_key,String(index))}>
              <div><span>{text(candidate.registry_state,"candidate · evidence only")}</span></div>
              <h3>{text(candidate.display_name,"Candidate")}</h3>
              {text(candidate.location)&&<p><strong>Location:</strong> {text(candidate.location)}</p>}
              {text(candidate.capacity)&&<p><strong>Capacity:</strong> {text(candidate.capacity)}</p>}
              {text(candidate.experience)&&<p><strong>Experience:</strong> {text(candidate.experience)}</p>}
              {text(candidate.story)&&<p><strong>Story:</strong> {text(candidate.story)}</p>}
              {text(candidate.reviews)&&<p><strong>Reviews:</strong> {text(candidate.reviews)}</p>}
              {unknowns.length>0&&<p><strong>Not established:</strong> {unknowns.join(" · ")}</p>}
              {evidence.length>0&&<p><strong>Evidence:</strong> {evidence.map((item,evidenceIndex)=><span key={evidenceIndex}>{evidenceIndex>0?" · ":""}<a href={text(item.url)} target="_blank" rel="noreferrer">{text(item.label,"source")}</a></span>)}</p>}
            </article>
          })}
        </div>
        <p className="myenv-runtime-warning">These records support discovery only. ProWorx decides whether any candidate is worth contacting or belongs in its environment.</p>
      </section>
    }
    if(primitive.renderer_key==="c1me.cancom_workspace"){
      const selected=cancomThreads.find(item=>item.thread_key===cancomSelectedThread)
      return <section key={primitive.primitive_key} className="myenv-connections-thread myenv-cancom-email">
        <div className="myenv-thread-heading">
          <p className="myenv-kicker">CANCOM · REVIEWED EXTERNAL PASSAGE</p>
          <h2>{primitive.display_label}</h2>
          <p>Compose, review, send, and continue external email from My Env. Directory and thread references are retained here; email payload custody remains with the provider.</p>
        </div>
        <form onSubmit={sendCanCom} className="myenv-thread-entries">
          <article>
            <div><span>COMPOSE</span><time>{cancomWorkContextKey||"My Env"}</time></div>
            <label>To<input type="email" value={cancomTo} onChange={event=>setCancomTo(event.target.value)} required /></label>
            <label>Name<input value={cancomDisplayName} onChange={event=>setCancomDisplayName(event.target.value)} /></label>
            <label>Organization<input value={cancomOrganization} onChange={event=>setCancomOrganization(event.target.value)} /></label>
            <label>Subject<input value={cancomSubject} onChange={event=>setCancomSubject(event.target.value)} maxLength={240} required /></label>
            <label>Message<textarea value={cancomBody} onChange={event=>setCancomBody(event.target.value)} rows={10} maxLength={12000} required /></label>
            <div className="myenv-initiative-card myenv-cancom-review">
              <div><span>REVIEW BEFORE SEND</span><h3>c3 Community Partners</h3></div>
              <p><strong>From:</strong> c3 Community Partners &lt;connect@c3field.online&gt;</p>
              <p><strong>To:</strong> {cancomTo||"—"}</p>
              <p><strong>Subject:</strong> {cancomSubject||"—"}</p>
              <pre style={{whiteSpace:"pre-wrap",fontFamily:"inherit"}}>{signaturePreview()}</pre>
            </div>
            <div className="myenv-action-row">
              <button type="submit" disabled={cancomBusy}>{cancomBusy?"SENDING…":"SEND CANCOM"}</button>
              <button type="button" onClick={()=>{setCancomTo("");setCancomDisplayName("");setCancomOrganization("");setCancomSubject("");setCancomBody("");setCancomWorkContextType("");setCancomWorkContextKey("");setCancomComposeThread("");setCancomNotice("Draft cleared.")}}>CLEAR</button>
            </div>
          </article>
        </form>
        {cancomNotice&&<p className="myenv-runtime-warning">{cancomNotice}</p>}
        {cancomDecision&&<details className="myenv-cancom-decision" open>
          <summary>CanCom decision evidence</summary>
          <dl>{["standing","disposition","reason_code","request_identity","provider_preflight","external_effects"].map(field=><div key={field}>
            <dt>{field}</dt><dd>{typeof cancomDecision[field]==="object"?JSON.stringify(cancomDecision[field],null,2):String(cancomDecision[field]??"unresolved")}</dd>
          </div>)}</dl>
          {Array.isArray(cancomDecision.missing_predicates)&&<p>Missing predicates: {cancomDecision.missing_predicates.join(", ")||"none"}</p>}
          {cancomDecision.registry_error&&<pre>{JSON.stringify(cancomDecision.registry_error,null,2)}</pre>}
        </details>}
        <div className="myenv-thread-entries">
          {cancomThreads.length===0&&<p className="myenv-relations-empty">No external CanCom threads yet.</p>}
          {cancomThreads.map(thread=><article key={thread.thread_key}>
            <div><span>{thread.last_direction||"email"}{thread.unread_count>0?" · "+thread.unread_count+" NEW":""}</span><time>{new Date(thread.last_activity_at).toLocaleString()}</time></div>
            <h3>{thread.contact?.display_name||thread.contact?.organization||thread.contact?.email||thread.thread_subject||"CanCom thread"}</h3>
            <p><strong>Subject:</strong> {thread.thread_subject||"—"}</p>
            {thread.work_context_key&&<p><strong>Context:</strong> {thread.work_context_key}</p>}
            <div className="myenv-action-row">
              <button type="button" onClick={()=>void loadCanComThread(thread)}>OPEN THREAD</button>
              <button type="button" onClick={()=>replyToCanComThread(thread)}>REPLY</button>
            </div>
          </article>)}
        </div>
        {selected&&<div className="myenv-thread-entries">
          <article>
            <div><span>THREAD</span><time>{selected.contact?.email||""}</time></div>
            <h3>{selected.thread_subject||"CanCom"}</h3>
            {cancomMessages.length===0&&<p>No message references resolved.</p>}
            {cancomMessages.map(message=><div key={message.message_ref_key} style={{marginTop:"1rem"}}>
              <p><strong>{message.direction==="inbound"?"REPLY":"SENT"}</strong> · {new Date(message.occurred_at).toLocaleString()}</p>
              <p><strong>{message.subject||selected.thread_subject}</strong></p>
              <pre style={{whiteSpace:"pre-wrap",fontFamily:"inherit"}}>{message.text||"[Provider content unavailable]"}</pre>
            </div>)}
          </article>
        </div>}
      </section>
    }
    if(primitive.renderer_key==="c1me.directory"){
      const participantContacts=directoryContacts.filter(contact=>contact.source_class==="active_my_env_participant_projection")
      const otherContacts=directoryContacts.filter(contact=>contact.source_class!=="active_my_env_participant_projection")
      return <section key={primitive.primitive_key} className="myenv-connections-thread">
        <div className="myenv-thread-heading">
          <p className="myenv-kicker">{participantContacts.length>0?"DIRECTORY · OPERATOR + OWNER PRIVATE":"DIRECTORY · OWNER PRIVATE"}</p>
          <h2>{primitive.display_label}</h2>
          <p>{participantContacts.length>0
            ?"Your operator view resolves every active personal My Env participant. Initiative membership is context, not a requirement for appearing here."
            :"Working contacts for My Env. A Directory entry does not create a c3 relationship, participation, standing, or authority."}</p>
        </div>

        {participantContacts.length>0&&<>
          <div className="myenv-thread-heading">
            <p className="myenv-kicker">ACTIVE PARTICIPANTS · OPERATOR</p>
            <h3>{participantContacts.length} active participant{participantContacts.length===1?"":"s"}</h3>
            <p>Resolved from active personal My Env standing. This projection does not create or change participant standing.</p>
          </div>
          <div className="myenv-thread-entries">
            {participantContacts.map(contact=>{
              const rawInitiatives=Array.isArray(contact.metadata?.active_initiatives)?contact.metadata?.active_initiatives:[]
              const initiativeLabels=(rawInitiatives as unknown[]).map(item=>{
                if(!item||typeof item!=="object"||Array.isArray(item))return ""
                const key=text((item as Record<string,unknown>).initiative_key)
                if(key==="47pct")return "4.7%"
                if(key==="million_dollar_mission")return "Million Dollar Mission"
                return key
              }).filter(Boolean)
              return <article key={contact.contact_key}>
                <div><span>ACTIVE MY ENV PARTICIPANT</span><time>{contact.updated_at?new Date(contact.updated_at).toLocaleString():""}</time></div>
                <h3>{contact.display_name||contact.organization||contact.email}</h3>
                {contact.organization&&contact.display_name&&<p>{contact.organization}</p>}
                <p>{contact.email}</p>
                {contact.phone&&<p>{contact.phone}</p>}
                <p><strong>Initiatives:</strong> {initiativeLabels.length>0?initiativeLabels.join(" · "):"No active initiative relation"}</p>
                <button type="button" onClick={()=>openContactInCanCom(contact)}>CANCOM</button>
              </article>
            })}
          </div>
        </>}

        <form onSubmit={saveDirectoryContact} className="myenv-thread-entries">
          <article>
            <div><span>ADD / UPDATE CONTACT</span></div>
            <label>Name<input value={directoryName} onChange={event=>setDirectoryName(event.target.value)} /></label>
            <label>Organization<input value={directoryOrganization} onChange={event=>setDirectoryOrganization(event.target.value)} /></label>
            <label>Email<input type="email" value={directoryEmail} onChange={event=>setDirectoryEmail(event.target.value)} required /></label>
            <label>Phone<input value={directoryPhone} onChange={event=>setDirectoryPhone(event.target.value)} /></label>
            <button type="submit" disabled={directoryBusy}>{directoryBusy?"SAVING…":"SAVE CONTACT"}</button>
          </article>
        </form>

        {directoryNotice&&<p className="myenv-runtime-warning">{directoryNotice}</p>}

        {otherContacts.length>0&&<>
          <div className="myenv-thread-heading">
            <p className="myenv-kicker">OTHER DIRECTORY CONTACTS</p>
            <p>Working contacts are separate from active My Env participant standing.</p>
          </div>
          <div className="myenv-thread-entries">
            {otherContacts.map(contact=><article key={contact.contact_key}>
              <div><span>{contact.source_class||"contact"}</span><time>{contact.updated_at?new Date(contact.updated_at).toLocaleString():""}</time></div>
              <h3>{contact.display_name||contact.organization||contact.email}</h3>
              {contact.organization&&contact.display_name&&<p>{contact.organization}</p>}
              <p>{contact.email}</p>
              {contact.phone&&<p>{contact.phone}</p>}
              <button type="button" onClick={()=>openContactInCanCom(contact)}>CANCOM</button>
            </article>)}
          </div>
        </>}

        {directoryContacts.length===0&&<p className="myenv-relations-empty">No Directory contacts yet.</p>}
      </section>
    }
    if(primitive.renderer_key==="c1me.pipeline"){
      const config=primitive.config||{}
      const stages=Array.isArray(config.pipeline_stages)?config.pipeline_stages.filter((item):item is string=>typeof item==="string"):[]
      const records=Array.isArray(config.records)?config.records.filter((item):item is Record<string,unknown>=>!!item&&typeof item==="object"):[]
      return <section key={primitive.primitive_key} className="myenv-connections-thread">
        <div className="myenv-thread-heading">
          <p className="myenv-kicker">PRIVATE OPERATOR VIEW · EVIDENCE-RESOLVED</p>
          <h2>{primitive.display_label}</h2>
          <p>{text(config.summary,"Relationship work projected from Registry evidence. Pipeline state does not create consent, standing, CURRENT, or authority.")}</p>
        </div>
        {stages.length>0&&<article className="myenv-initiative-card"><div><span>PIPELINE</span><h3>{stages.join(" → ")}</h3></div></article>}
        <div className="myenv-thread-entries">
          {records.length===0&&<p className="myenv-relations-empty">No pipeline records resolved.</p>}
          {records.map((record,index)=><article key={text(record.relationship_key,text(record.email,String(index)))}>
            <div><span>{text(record.stage,"CAPTURE")}</span>{text(record.last_touch)&&<time>{text(record.last_touch)}</time>}</div>
            <h3>{text(record.organization,text(record.display_name,"Relationship"))}</h3>
            {text(record.display_name)&&<p><strong>Contact:</strong> {text(record.display_name)}</p>}
            {text(record.signal)&&<p><strong>Signal:</strong> {text(record.signal)}</p>}
            <p><strong>Next:</strong> {text(record.next_encounter,"reply or discovery conversation")}</p>
            <p><strong>Observed problem:</strong> {text(record.observed_problem,"Not yet established")}</p>
            <div className="myenv-action-row">
              <button type="button" onClick={()=>sendPipelineRecordToCalendar(record)}>SEND TO CALENDAR</button>
              {text(record.email)&&<button type="button" onClick={()=>openPipelineRecordInCanCom(record)}>OPEN IN CANCOM</button>}
            </div>
          </article>)}
        </div>
        <p className="myenv-runtime-warning">Progress only from evidenced replies and discovery. Outreach alone does not establish a problem or relationship standing.</p>
      </section>
    }
    if(primitive.renderer_key==="c1me.native_connections"){
      const has47pct=initiativeConnections.some(connection=>connection.initiative_key==="47pct")
      return <section key={primitive.primitive_key} className="myenv-connections-thread">
        <div className="myenv-thread-heading"><p className="myenv-kicker">CANCOM · C3-NATIVE</p><h2>CanCom · {primitive.display_label}</h2><p>People and initiative relations appear here only after their governed passage resolves. Personal messages use end-to-end encrypted CanCom passage.</p></div>
        <div className="myenv-thread-entries">
          {initiativeConnections.map(connection=>{
            const initiative=initiatives.find(item=>item.initiative_key===connection.initiative_key)
            const entry=initiative?.components.find(component=>component.renderer_key==="initiative.entry_card")
            const label=connection.initiative_key==="47pct"?"4.7%":text(entry?.config?.title,connection.initiative_key)
            return <article key={connection.visibility_key}>
              <div><span>initiative connection</span><time>{new Date(connection.visible_at).toLocaleString()}</time></div>
              <h3>{label}</h3>
              <p>{connection.visibility_source} → {connection.target_environment_key||"connected environment"}</p>
            </article>
          })}
          {!has47pct&&<article className="myenv-initiative-card">
            <div><span>available passage</span><h3>4.7%</h3><p>Connect this environment to the 4.7% initiative through its required 3-2-2 acknowledgment. Starting the passage does not create support, attendance, contribution, or C2 standing.</p></div>
            <button type="button" onClick={()=>void begin47pctConnection()} disabled={initiativeConnectionBusy}>{initiativeConnectionBusy?"PREPARING…":"CONNECT TO 4.7%"}</button>
          </article>}
          {nativeConnections.length===0&&initiativeConnections.length===0&&<p className="myenv-relations-empty">No active c3 connections yet.</p>}
          {nativeConnections.map(connection=><article key={connection.connection_key}><div><span>person connection</span><time>{new Date(connection.formed_at).toLocaleString()}</time></div><h3>{connection.other.display_name||"Connected environment"}</h3>{connection.messages.slice(-5).map(item=><p key={item.message_key}><strong>{item.sender_relationship_key===connection.other.relationship_key?(connection.other.display_name||"Connection")+": ":"You: "}</strong>{item.body}</p>)}</article>)}
        </div>
        {initiativeConnectionNotice&&<p className="myenv-initiative-notice" role="status">{initiativeConnectionNotice}</p>}
        <p className="myenv-runtime-warning">{cancomE2eeStanding==="ready"
          ?"New personal connection messages leave this device only as end-to-end encrypted ciphertext. Legacy messages predate E2EE; Registry retains passage evidence, not message text."
          :"Secure CanCom messaging is held until this browser can establish its local device encryption identity."}</p>
        {nativeConnections.length>0&&<form className="myenv-thread-compose" onSubmit={sendNativeMessage}>
          <select aria-label="Connected environment" disabled={messagePending||connectionBusy} value={selectedConnection} onChange={e=>setSelectedConnection(e.target.value)}>
            {nativeConnections.map(connection=><option key={connection.connection_key} value={connection.connection_key}>{connection.other.display_name||"Connected environment"}</option>)}
          </select>
          <select aria-label="Message type" disabled={messagePending||connectionBusy} value={connectionMessageType} onChange={e=>setConnectionMessageType(e.target.value)}>
            <option value="note">Note</option><option value="introduction">Introduction</option><option value="opportunity">Opportunity</option><option value="follow_up">Follow-up</option>
          </select>
          <textarea aria-label="Connection message" rows={3} maxLength={5000} disabled={messagePending||connectionBusy} value={connectionMessage} onChange={e=>setConnectionMessage(e.target.value)} placeholder="Leave a message on this connection ledger."/>
          <button type="submit" disabled={connectionBusy||!selectedConnection||!connectionMessage.trim()}>{messagePending?"RETRY SAME ENCRYPTED MESSAGE":"SEND TO CONNECTION"}</button>
        </form>}
        {connectionNotice&&<p className="myenv-initiative-notice" role="status">{connectionNotice}</p>}
      </section>
    }
    if(primitive.renderer_key==="c1me.invite_connection"){
      return <section key={primitive.primitive_key} className="myenv-connections-thread">
        <div className="myenv-thread-heading"><p className="myenv-kicker">CANCOM · RELATIONAL PASSAGE</p><h2>{primitive.display_label}</h2><p>Prepare a personalized invitation from this environment. The connection forms only when the recipient authenticates into their environment.</p></div>
        <form className="myenv-thread-compose" onSubmit={prepareInvite}>
          {data?.provider_authenticated&&<p>Personal invitation. Initiative invitations use their own qualified scope.</p>}
          <textarea disabled={inviteBusy||invitePending} aria-label="Invitation message" rows={3} maxLength={1200} value={inviteMessage} onChange={e=>setInviteMessage(e.target.value)} placeholder="Add a personal invitation message."/>
          <select disabled={data?.provider_authenticated||inviteBusy||invitePending} aria-label="Initiative context" value={inviteInitiative} onChange={e=>setInviteInitiative(e.target.value)}>
            <option value="">No initiative context</option>
            {initiatives.map(initiative=><option key={initiative.initiative_key} value={initiative.initiative_key}>{initiativeLabel(initiative)}</option>)}
          </select>
          <button type="submit" disabled={inviteBusy}>{invitePending?"RETRY SAME REQUEST":"PREPARE INVITE"}</button>
        </form>
        {inviteNotice&&<p className="myenv-initiative-notice" role="status">{inviteNotice}</p>}
        {inviteCopy&&!invitePending&&<article className="myenv-initiative-card">
          {data?.provider_authenticated&&<button disabled={inviteBusy} onClick={()=>void withdrawPreparedInvite()}>Withdraw invitation</button>}
          <div><span>personalized invite</span><h3>Copy & send</h3><p>{data?.provider_authenticated?"The link carries an opaque invitation reference. It does not grant access or create a connection.":"The link carries this invitation's opaque provenance into the selected initiative Connect surface."}</p></div>
          <textarea aria-label="Prepared invitation" rows={7} readOnly value={inviteCopy} onFocus={event=>event.currentTarget.select()}/>
          <button type="button" onClick={()=>void copyPreparedInvite()}>COPY INVITATION</button>
        </article>}
      </section>
    }
    return null
  }

  if(state==="held" || (state!=="claiming" && state!=="loading" && (!data?.environment || !data.envpac))) return <DnrBackdrop/>
  if(state==="claiming"||state==="loading"||!data?.environment||!data.envpac){
    return <main className="myenv-shell myenv-held"><section><p className="myenv-kicker">c3 Community Partners</p><h1>My Environment</h1><p>{message}</p></section></main>
  }
  if(state==="intro"){
    return <main className="myenv-shell myenv-arrival" aria-label="Entering your environment"><video className="myenv-arrival-video" src={ARRIVAL_VIDEO} autoPlay muted playsInline preload="auto" onEnded={()=>setState("ready")} onError={()=>setState("ready")}/><button type="button" className="myenv-skip" onClick={()=>setState("ready")}>Skip introduction</button></main>
  }

  const has47pct=initiatives.some(initiative=>initiative.initiative_key==="47pct")
  const genericBackdrop=!data.presentation||["c3_field_c1me_live_backdrop_v1","c3_field_environment_opening_visual_v1"].includes(data.presentation.opening_visual_asset_key)
  const design=data.current_state_presentation
  const glyphMode=Boolean(data.current_state_glyph_presentation)
  const backdrop=genericBackdrop?(glyphMode?"":design?.backdropUrl||""):(data.presentation?.opening_visual_url||"")
  const availableComponents=[...runtimeComponents,...contextualComponents]
  const activeComponent=activePanel?.startsWith("primitive:")
    ?availableComponents.find(primitive=>"primitive:"+primitive.primitive_key===activePanel)
    :null
  const activeInitiative=activePanel?.startsWith("initiative:")
    ?initiatives.find(initiative=>"initiative:"+initiative.initiative_key===activePanel)
    :null
  const activeOwnerLifecycle=activePanel==="owner:lifecycle"
  const activeStash=Boolean(design&&activePanel==="current-state:stash")
  const inviteComponent=availableComponents.find(component=>component.renderer_key==="c1me.invite_connection")
  const fieldRoutes:Record<string,string>={Connect:"/connect",Contribute:"/contribute",Create:"/create"}
  const workspaceRenderers:Record<string,string>={CURRENT:"c1me.current","My PACs":"c1me.my_pacs","My Sparks":"c1me.my_sparks",Canopy:"c1me.canopy","My Canopy":"c1me.canopy",Connections:"c1me.native_connections"}
  const groupedComponents={
    core:availableComponents.filter(primitive=>componentGroup(primitive)==="core"),
    work:availableComponents.filter(primitive=>componentGroup(primitive)==="work"),
    relations:availableComponents.filter(primitive=>componentGroup(primitive)==="relations"),
    other:availableComponents.filter(primitive=>componentGroup(primitive)==="other")
  }
  const hasOperatorContext=
    data.operator_context?.resolution==="operator_context_resolved" &&
    (data.operator_context.operator_count||0)>0 &&
    (data.operator_context.operators||[]).some(operator=>operator.operator_role==="operator"&&operator.boundary==="notchazz_pass")
  const environmentItemCount=availableComponents.length+initiatives.length

  return <main className={"myenv-shell myenv-environment"+(glyphMode?" myenv-glyph-experience":"")} aria-label="My Environment" data-runtime-contract={runtimeComponentContract}>
    {backdrop&&<img className="myenv-backdrop" src={backdrop} alt="" aria-hidden="true"/>}
    <CurrentConstellation tokens={currentTokens}/>
    <div className="myenv-environment-wash" aria-hidden="true"/>
    {design?<header className="current-state-heading">
      <h1>{design.title}</h1>
      <p>{design.tagline}</p>
      <p>{design.line}</p>
      <a className="current-state-field-entry" href={design.fieldEntry}>{design.fieldEntryLabel}</a>
      {glyphMode&&inviteComponent&&<button type="button" className="current-state-invite-entry" onClick={()=>setActivePanel("primitive:"+inviteComponent.primitive_key)}>Invite Connection</button>}
    </header>:<section className="myenv-place" aria-label="c1ME environment">
      <div className="myenv-presence">
        <p className="myenv-kicker">c1ME.env</p>
        <h1>{data.owner?.display_name?.trim()||"My Environment"}</h1>
        <p className="myenv-presence-hint">{environmentItemCount} things are available in this environment · open the Environment Index</p>
      </div>
    </section>}
    <CurrentStateGlyphPresentation evidence={data.current_state_glyph_presentation} envKey={data.environment.env_key} envpacKey={data.envpac.envpac_key} onResolved={setGlyphResolved} overlays={availableComponents.map(c=>c.renderer_key)} onOverlay={key=>{const component=availableComponents.find(c=>c.renderer_key===key);if(component)setActivePanel("primitive:"+component.primitive_key)}}/>
    {design&&!glyphResolved&&<nav className="current-state-navigation" aria-label="Current State">
      <div>
        {design.fieldNavigation.map(label=><a key={label} href={new URL(fieldRoutes[label],design.fieldEntry).href}>{label}</a>)}
      </div>
      <div>
        {design.workspaceOverlays.map(label=>{
          if(label==="My Stash") return <button key={label} type="button" onClick={()=>setActivePanel("current-state:stash")}>{label}</button>
          const component=availableComponents.find(item=>item.renderer_key===workspaceRenderers[label])
          return component?<button key={label} type="button" onClick={()=>setActivePanel("primitive:"+component.primitive_key)}>{label}</button>:null
        })}
      </div>
    </nav>}

    {runtimeNotice&&<p className="myenv-runtime-notice" role="status">{runtimeNotice}</p>}
    {profileNotice&&<p className="myenv-runtime-notice" role="status">{profileNotice}</p>}
    {initiatives.some(initiative=>initiative.initiative_key==="47pct")&&<aside className="myenv-runtime-notice myenv-eternal-flame" aria-label="Eternal Flame memorial"><EternalFlame compact /></aside>}

    <button
      type="button"
      className="myenv-index-toggle"
      aria-expanded={environmentIndexOpen}
      aria-controls="myenv-environment-index"
      onClick={()=>setEnvironmentIndexOpen(value=>!value)}
    >
      <span>ENVIRONMENT INDEX</span><strong>{environmentItemCount}</strong>
    </button>

    <nav id="myenv-environment-index" className={"myenv-index"+(environmentIndexOpen?" myenv-index--open":"")} aria-label="Environment Index">
      <div className="myenv-index-head">
        <div><span>MY ENVIRONMENT</span><strong>Environment Index</strong></div>
        <small>{environmentItemCount} available</small>
        <button type="button" aria-label="Close Environment Index" onClick={()=>setEnvironmentIndexOpen(false)}>×</button>
      </div>
      {([
        ["core","Core",groupedComponents.core],
        ["work","Work",groupedComponents.work],
        ["relations","Relations",groupedComponents.relations],
        ["other","Other",groupedComponents.other]
      ] as Array<[ComponentGroupKey,string,RuntimeComponent[]]>).map(([key,label,items])=>items.length>0&&<section className="myenv-index-group" key={key}>
        <p>{label}</p>
        {items.map(primitive=><button
          key={primitive.primitive_key}
          type="button"
          className="myenv-index-item"
          aria-current={activePanel==="primitive:"+primitive.primitive_key?"page":undefined}
          onClick={()=>{setActivePanel("primitive:"+primitive.primitive_key);setEnvironmentIndexOpen(false)}}
        >
          <span>{primitive.display_label}</span>
          <small>{componentMeta(primitive)}</small>
        </button>)}
      </section>)}
      {initiatives.length>0&&<section className="myenv-index-group">
        <p>Initiatives</p>
        {initiatives.map(initiative=>{
          const label=initiativeLabel(initiative)
          return <button
            key={initiative.initiative_key}
            type="button"
            className="myenv-index-item myenv-index-item--initiative"
            aria-current={activePanel==="initiative:"+initiative.initiative_key?"page":undefined}
            onClick={()=>{setActivePanel("initiative:"+initiative.initiative_key);setEnvironmentIndexOpen(false)}}
          >
            <span>{label}</span>
            <small>{initiative.target_environment_key||"initiative relation"}</small>
          </button>
        })}
      </section>}
      <section className="myenv-index-group myenv-index-system">
        <p>Environment</p>
        <button
          type="button"
          className="myenv-index-item"
          aria-current={activeOwnerLifecycle?"page":undefined}
          onClick={()=>{setActivePanel("owner:lifecycle");setEnvironmentIndexOpen(false);void refreshOwnerLifecycle()}}
        >
          <span>Ownership & Exit</span>
          <small>PAC portability · terminate My Env</small>
        </button>
      </section>
      {hasOperatorContext&&<section className="myenv-index-group myenv-index-system">
        <p>System</p>
        <a className="myenv-index-item myenv-index-system-link" href="/c3ops">
          <span>C3OPS ↗</span>
          <small>operator system surface</small>
        </a>
      </section>}
    </nav>

    {(activeComponent||activeInitiative||activeOwnerLifecycle||activeStash)&&<div
      className="myenv-overlay"
      role="presentation"
      onMouseDown={event=>{if(event.currentTarget===event.target)setActivePanel(null)}}
    >
      <section className="myenv-panel" role="dialog" aria-modal="true" aria-label={activeStash?"My Stash":activeOwnerLifecycle?"Ownership & Exit":(activeComponent?.display_label||"Initiative")}>
        <button className="myenv-panel-close" type="button" aria-label="Close" onClick={()=>setActivePanel(null)}>×</button>
        {activeStash&&<section className="myenv-connections-thread">
          <h2>My Stash</h2>
          <button type="button" disabled={stashBusy} onClick={()=>void readStash()}>Load saved references</button>
          {stashNotice&&<p role="status">{stashNotice}</p>}
          {stashItems&&(stashItems.length?<ul>{stashItems.map((label,index)=><li key={index}>{label}</li>)}</ul>:<p>No saved references.</p>)}
        </section>}
        {design?.inviteConnection&&inviteComponent&&activeComponent?.renderer_key==="c1me.native_connections"&&
          <button type="button" className="current-state-invite" onClick={()=>setActivePanel("primitive:"+inviteComponent.primitive_key)}>Invite Connection</button>}
        {activeComponent&&renderComponent(activeComponent)}
        {activeOwnerLifecycle&&<section className="myenv-connections-thread">
          <div className="myenv-thread-heading">
            <p className="myenv-kicker">OWNERSHIP · PORTABILITY · EXIT</p>
            <h2>Ownership & Exit</h2>
            <p>Your My Env is yours to end. Ending it closes active participation and passage. It does not erase historical evidence or change who owns a PAC.</p>
          </div>
          {!ownerLifecycle&&<p className="myenv-runtime-warning">{ownerLifecycleNotice||"Resolving ownership state…"}</p>}
          {ownerLifecycle&&<div className="myenv-thread-entries">
            <article>
              <div><span>OWNED PACS</span><span>{ownerLifecycle.owned_pac_count||0}</span></div>
              <h3>Take your owned PACs with you</h3>
              <p>The portable package includes the Registry manifests, lineage, integrity references, and custody references for PACs explicitly owned by you.</p>
              <p><strong>{ownerLifecycle.non_owned_reference_count||0}</strong> PACs in this environment are custody/reference-only and are not exported as your property.</p>
              <button type="button" disabled={ownerLifecycleBusy} onClick={()=>void exportOwnedPacs()}>{ownerLifecycleBusy?"PREPARING…":"DOWNLOAD MY OWNED PAC PACKAGE"}</button>
              {ownerExportReceipt&&<p><strong>Export receipt:</strong> {ownerExportReceipt}</p>}
            </article>
            {(ownerLifecycle.transfer_blockers||[]).length>0&&<article>
              <div><span>REFERENCE / CUSTODY ONLY</span></div>
              <h3>Not included as your owned property</h3>
              <p>These PACs remain visible for lineage, but this environment does not establish that you own them.</p>
              <ul>
                {(ownerLifecycle.transfer_blockers||[]).map(item=><li key={item.pac_key}><strong>{item.pac_key}</strong>{item.pac_type?" · "+item.pac_type:""} · {(item.ownership_resolution||"reference only").replace(/_/g," ")}</li>)}
              </ul>
            </article>}
            <article>
              <div><span>TERMINATE MY ENV</span></div>
              <h3>End this environment</h3>
              <p>This revokes active My Env sessions, initiative visibility, active connections, and new CanCom passage rooted through this environment. Historical records and PAC lineage remain.</p>
              <label>Owned PAC disposition
                <select value={ownerTerminationDisposition} onChange={event=>setOwnerTerminationDisposition(event.target.value as "retain_c3_field_custody"|"portable_export")}>
                  <option value="retain_c3_field_custody">Leave c3 Field as custodian</option>
                  <option value="portable_export">Export my owned PAC package first</option>
                </select>
              </label>
              {ownerTerminationDisposition==="portable_export"&&!ownerExportReceipt&&<p className="myenv-runtime-warning">Download your owned PAC package first. The export receipt is required before termination.</p>}
              <label><input type="checkbox" checked={ownerTerminationHistoryAck} onChange={event=>setOwnerTerminationHistoryAck(event.target.checked)} /> I understand termination does not erase historical evidence.</label>
              <label><input type="checkbox" checked={ownerTerminationReentryAck} onChange={event=>setOwnerTerminationReentryAck(event.target.checked)} /> I understand returning later requires an explicit new re-entry passage.</label>
              <label>Type TERMINATE MY ENVIRONMENT
                <input value={ownerTerminationText} onChange={event=>setOwnerTerminationText(event.target.value)} autoComplete="off" />
              </label>
              <button
                type="button"
                disabled={ownerLifecycleBusy||ownerTerminationText!=="TERMINATE MY ENVIRONMENT"||!ownerTerminationHistoryAck||!ownerTerminationReentryAck||(ownerTerminationDisposition==="portable_export"&&!ownerExportReceipt)}
                onClick={()=>void terminateMyEnv()}
              >{ownerLifecycleBusy?"WORKING…":"TERMINATE MY ENVIRONMENT"}</button>
              <p><small>No hard delete. Ownership survives termination; custody and active standing are handled separately.</small></p>
            </article>
          </div>}
          {ownerLifecycleNotice&&<p className="myenv-runtime-warning" role="status">{ownerLifecycleNotice}</p>}
        </section>}
        {activeInitiative&&<section className="myenv-connections-thread">
          <div className="myenv-thread-heading">
            <p className="myenv-kicker">{(activeInitiative.context_class==="operator"?"operator":activeInitiative.visibility_source).toUpperCase()}</p>
            <h2>{initiativeLabel(activeInitiative)}</h2>
            <p>{activeInitiative.context_class==="operator"
              ?"This initiative is available because this environment carries an active initiative-operator binding. Operator context does not create participant standing."
              :"This initiative is visible because this environment has an evidenced encounter or invitation relation."}</p>
          </div>
          {activeInitiative.initiative_key==="47pct"&&<article className="myenv-initiative-card myenv-initiative-memorial" aria-label="Eternal Flame memorial"><span>MEMORIAL</span><EternalFlame /></article>}
          {activeInitiative.components.filter(component=>component.renderer_key==="initiative.entry_card").map(component=>{
            const config=component.config||{}
            const held=config.display_state==="held"||config.interaction_enabled===false
            const holdReasons=Array.isArray(config.hold_reasons)?config.hold_reasons.filter((value):value is string=>typeof value==="string"):[]
            return <article key={component.component_key} className="myenv-initiative-card" aria-disabled={held||undefined} style={held?{opacity:.58,filter:"grayscale(1)"}:undefined}>
              <div>
                <span>{held?text(config.status_label,"HOLD"):text(config.target_environment_label,activeInitiative.target_environment_key||"initiative")}</span>
                <h3>{text(config.title,activeInitiative.initiative_key)}</h3>
                {text(config.summary)&&<p>{text(config.summary)}</p>}
                {held&&holdReasons.length>0&&<ul>{holdReasons.map(reason=><li key={reason}>{reason}</li>)}</ul>}
              </div>
              {!held&&text(config.route)&&<a href={text(config.route)}>ENTER →</a>}
            </article>
          })}
        </section>}
      </section>
    </div>}
  </main>
}
