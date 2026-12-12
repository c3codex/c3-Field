import {useEffect,useState} from 'react'
export type ProfileCardContent={
  display_label:string
  about?:string|null
  interests?:string|null
  location_region?:string|null
  open_to?:string[]
}

// Shared presentation only. Rendering a card creates no sharing authority.
export default function ProfileCard({profile,visibilityLabel,imageSrc}:{profile:ProfileCardContent;visibilityLabel?:string;imageSrc?:string}){
  const [failed,setFailed]=useState(false)
  useEffect(()=>setFailed(false),[imageSrc])
  return <div className="myenv-profile-review-card">
    <div className="myenv-profile-review-head">
      {imageSrc&&!failed&&<img src={imageSrc} alt={profile.display_label+" profile picture"} width={96} height={96} style={{objectFit:"cover"}} onError={()=>setFailed(true)}/>}
      {failed&&<span>Picture unavailable</span>}
      <div>
        <p className="myenv-kicker">PROFILE</p>
        <h3>{profile.display_label}</h3>
        {profile.location_region&&<p>{profile.location_region}</p>}
      </div>
      {visibilityLabel&&<span className="myenv-profile-review-visibility">{visibilityLabel}</span>}
    </div>
    {profile.about&&<section><h4>About</h4><p>{profile.about}</p></section>}
    {profile.interests&&<section><h4>Interests</h4><p>{profile.interests}</p></section>}
    {!!profile.open_to?.length&&<section>
      <h4>Open to</h4>
      <div className="myenv-profile-review-tags">{profile.open_to.map(item=><span key={item}>{item}</span>)}</div>
    </section>}
  </div>
}
