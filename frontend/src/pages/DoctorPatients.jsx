import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API_URL from "../api";

function DoctorPatients() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const storedDoctor = localStorage.getItem("doctor");
    const storedToken = localStorage.getItem("doctorToken");

    if (!storedDoctor || !storedToken) {
      navigate("/doctor-login");
      return;
    }

    async function fetchPatients() {
      try {
        setLoading(true);
        const response = await fetch(`${API_URL}/medical-records/patients`, {
          headers: {
            Authorization: `Bearer ${storedToken}`,
          },
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load patients.");
        }

        setPatients(data);
      } catch (err) {
        setError(err.message || "Unable to load patients. Make sure the backend is running.");
      } finally {
        setLoading(false);
      }
    }

    fetchPatients();
  }, [navigate]);

  if (loading) {
    return (
      <main className="page-container">
        <p>Loading your patients...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="page-container">
        <p className="error-message">{error}</p>
        <button type="button" onClick={() => navigate("/doctor-dashboard")}>
          Back to Dashboard
        </button>
      </main>
    );
  }

  return (
    <main className="page-container">
      <h1>My Patients</h1>
      <button
        type="button"
        onClick={() => navigate("/doctor-dashboard")}
        className="secondary-btn"
      >
        ← Back to Dashboard
      </button>

      {patients.length === 0 ? (
        <p>No patients found.</p>
      ) : (
        <div className="form-card">
          <table>
            <thead>
              <tr>
                <th>Patient Name</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((patient) => (
                <tr key={patient._id}>
                  <td>{patient.fullName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

export default DoctorPatients;