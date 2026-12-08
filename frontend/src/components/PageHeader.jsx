// Purpose: Provide a consistent page title, home link, and optional image or accessory content.
import { Link } from "react-router-dom";
import "./PageHeader.css";

export default function PageHeader({
  title,
  image = null,
  imageClassName = "",
  rightContent = null,
}) {
  return (
    <header className={`page-header${image ? " page-header-has-image" : ""}`}>
      <Link className="page-header-brand" to="/" aria-label="JET TRACK home">
        <img src="/images/jet-track-logo.png" alt="" />
      </Link>
      <h1 className="page-header-title">{title}</h1>
      <div className="page-header-accessory">
        {rightContent}
        {image && (
          <img
            className={`page-header-image ${imageClassName}`}
            src={image}
            alt=""
          />
        )}
      </div>
    </header>
  );
}
