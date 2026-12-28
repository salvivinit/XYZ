import { Link } from 'react-router-dom';
import { PageHead, Seo } from '../../components/common';

export default function NotFound() {
  return <><Seo title="Page not found" noindex /><PageHead eyebrow="404" title="This page did not make the final cut" text="The link may be old or mistyped."><Link to="/" className="btn mt-8">Back home</Link></PageHead></>;
}
