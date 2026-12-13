import {c1RuntimePackage} from './c1RuntimePackage';

// Existing C1 encounter copy, not new agreements or inferred standing.
export const nativeFirstUseNotice=Object.freeze({
 scope:'c1_connect_relationship',
 consent:c1RuntimePackage.copy.consent,
 accuracy:c1RuntimePackage.copy.attestation,
 participation:c1RuntimePackage.copy.participationIntention,
 custody:c1RuntimePackage.copy.custodyNotice,
});
export const nativeFirstUseNoticeBytes=JSON.stringify(nativeFirstUseNotice);
export async function nativeFirstUseNoticeDigest(){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(nativeFirstUseNoticeBytes));
 return [...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
