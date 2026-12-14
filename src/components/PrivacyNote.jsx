import "../styles/policy.css";

export default function PrivacyNote({ hotelName }) {
  return (
    <p className="privacy-note">
      By sending this, you agree that {hotelName} may use your details only to
      handle your request. We collect only what is needed and will not use it for
      marketing without your consent.
    </p>
  );
}