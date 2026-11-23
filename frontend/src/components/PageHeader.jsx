import { Link } from "react-router-dom";
import "./PageHeader.css";

export default function PageHeader({ title, rightContent = null }) {
  return (
    <header className="page-header">
      <Link className="page-header-brand" to="/" aria-label="JET TRACK home">
        <span>JET</span>
        <span>TRACK</span>
      </Link>
      <h1 className="page-header-title">{title}</h1>
      <div className="page-header-accessory">{rightContent}</div>
    </header>
  );
}
