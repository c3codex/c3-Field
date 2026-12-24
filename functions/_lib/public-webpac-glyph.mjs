/** Existing shared glyph member contract, mounted in a verified public WebPAC. */
export function isRegisteredGlyphMember(member) {
  return member?.member_kind === 'asset' && member.member_role === 'presentation_media' ||
    member?.member_kind === 'media' && member.member_role === 'media'
}

export async function readPublicWebpacGlyph(env, verifiedProjection, glyph, readRows) {
  if (verifiedProjection?.standing !== 'ACT' || !verifiedProjection.pac_key || verifiedProjection.snapshot?.release_state !== 'public' || verifiedProjection.snapshot?.authority_effect !== 'none' || !glyph) throw Error('public_webpac_glyph_unresolved')
  const members=await readRows(env,'c3_pac_member',
    'member_key,member_kind,member_role,source_object_key,custody_provider,custody_identifier,custody_location,runtime_uri,integrity_algorithm,integrity_value,release_scope,metadata',
    {pac_key:'eq.'+verifiedProjection.pac_key,runtime_uri:'eq.'+glyph.runtime_uri,standing:'eq.active',release_scope:'eq.registered'})
  const m=members[0],meta=m?.metadata
  const bytes=meta?.bytes,mime=meta?.mime
  const pages=m?.custody_provider==='cloudflare_pages'
  const custody=pages ? m.custody_identifier==='c3-field' && typeof m.custody_location==='string' && /^welcome\/glyphs\/[a-zA-Z0-9_.-]+\.webp$/.test(m.custody_location) && glyph.object_version==='sha256:'+glyph.sha256 : m?.custody_provider==='supabase' && m.custody_identifier==='c3-field-media'
  if (members.length!==1 || !isRegisteredGlyphMember(m) || m.member_key!==glyph.member_key ||
      m.source_object_key!==glyph.asset_key || m.runtime_uri!==glyph.runtime_uri ||
      m.integrity_algorithm!=='sha256' || m.integrity_value!==glyph.sha256 ||
      !/^[a-f0-9]{64}$/.test(glyph.sha256) || m.release_scope!=='registered' ||
      !custody ||
      typeof m.custody_location!=='string' || !m.custody_location ||
      m.custody_location.split('/').some(p=>!p || p==='.' || p==='..') ||
      meta?.object_version!==glyph.object_version || mime!=='image/webp' ||
      !Number.isSafeInteger(bytes) || bytes<=12 || bytes>2_000_000 ||
      meta.width!==glyph.width || meta.height!==glyph.height) throw Error('public_webpac_glyph_member_mismatch')
  // This describes the verified member for the existing delivery adapter. It
  // does not assert an Operator approval row or create any registered standing.
  return {asset_key:glyph.asset_key,standing:'registered_public_webpac_member',
    public_retrieval_standing:'bounded_public_runtime',hash_algorithm:'sha256',
    content_hash:m.integrity_value,byte_size:bytes,mime_type:mime,
    authoritative_custody_provider:m.custody_provider,
    authoritative_custody_identifier:m.custody_identifier,
    authoritative_custody_location:m.custody_location}
}
