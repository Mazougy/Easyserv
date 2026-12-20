import { Link } from 'react-router-dom'

export default function Brand({ descriptor = 'Local services marketplace' }) {
  return (
    <Link className="brand" to="/">
      <img className="brand-mark" src={`${import.meta.env.BASE_URL}easyserv-mark.webp`} width="56" height="56" alt="" />
      <span className="brand-text"><strong>EasyServ</strong>{descriptor && <small>{descriptor}</small>}</span>
    </Link>
  )
}
