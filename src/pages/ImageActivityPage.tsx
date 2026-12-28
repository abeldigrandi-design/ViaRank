import ImageActivityReviewPanel from "../components/ImageActivityReviewPanel";
import { useNavigate, useLocation } from "react-router-dom";
import ImageActivityCard from "../components/ImageActivityCard";
import "./ImageActivityPage.css";

export default function ImageActivityPage() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <main className="vr-image-page" style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg, #102b46, #07527e)",
      color: "white",
      padding: 16,
    }}>
      <button
        onClick={() => navigate("/validar-actividad", {
          state: location.state,
        })}
        style={{
          background: "#15527e",
          border: "2px solid #71d7f5",
          borderRadius: 12,
          color: "white",
          padding: "8px 16px",
          fontSize: 18,
        }}
      >
        ‹ Volver
      </button>

      <h1 style={{ textAlign: "center" }}>
        Validar actividad con <span style={{ color: "#ff971f" }}>IA</span>
      </h1>

      <ImageActivityCard />
      <ImageActivityReviewPanel />
    </main>
  );
}