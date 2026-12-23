// The store name on black before the home page appears, once per visit. The script decides before the first
// paint, so shoppers without scripts, or who have seen it, never get a covered page.
const DECIDE = `try{if(location.pathname==='/'&&!sessionStorage.getItem('opened')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){sessionStorage.setItem('opened','1');document.documentElement.dataset.opening='true'}}catch{}`

export function Opening({ name }: { name: string }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: DECIDE }} />
      <div aria-hidden className="opening">
        <span>{name}</span>
      </div>
    </>
  )
}
