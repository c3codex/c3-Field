export const PUBLIC_LISTING_INTENT=Object.freeze({protocol:'public_profile_card_listing_v1',contract_key:'c1_profile_card_encounter_v1',access_scope:'public',discoverability:'listed',authorization_lifetime:'continuing_while_qualified'})
export function publicListingIntent(contractSha){
 if(contractSha!==undefined&&!/^[a-f0-9]{64}$/.test(contractSha))throw Error('exact_registered_consent_contract_required')
 return {...PUBLIC_LISTING_INTENT,...(contractSha?{contract_sha256:contractSha}:{})}
}
export function publicListingDecision(payload,prepared,action){
 if(action==='withdraw'){const {public_listing_intent,...privateSafe}=payload;return {...privateSafe,action,scope_sha256:prepared.recorded_scope_sha256,expected_head:prepared.expected_head}}
 if(!/^[a-f0-9]{64}$/.test(prepared.scope.contract_sha256||''))throw Error('exact_registered_consent_contract_required')
 const intent=publicListingIntent(prepared.scope.contract_sha256)
 return {...payload,action,public_listing_intent:intent,scope_sha256:prepared.scope_sha256,expected_head:prepared.expected_head}
}
