import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API_URL from "../api";

function DoctorAppointments() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const storedDoctor = localStorage.getItem("doctor");
    const storedToken = localStorage.getItem("doctorToken");

    if (!storedDoctor || !storedToken) {
      navigate("/doctor-login");
      return;
    }

    let doctor;
    try {
      doctor = JSON.parse(storedDoctor);
    } catch {
      navigate("/doctor-login");
      return;
    }

    const doctorId = doctor.id;

    async function fetchDoctorAppointments() {
      try {
        setLoading(true);
        const response = await fetch(`${API_URL}/appointments/doctor/${doctorId}`, {
          headers: {
            Authorization: `Bearer ${storedToken}`,
          },
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load appointments.");
        }

        setAppointments(data);
      } catch (err) {
        setError(err.message || "Unable to load appointments. Make sure the backend is running.");
      } finally {
        setLoading(false);
      }
    }

    fetchDoctorAppointments();
  }, [navigate]);

  if (loading) {
    return (
      <main className="page-container">
        <p>Loading your appointments...</p>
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
      <h1>My Appointments</h1>
      <button
        type="button"
        onClick={() => navigate("/doctor-dashboard")}
        className="secondary-btn"
      >
        ← Back to Dashboard
      </button>

      {appointments.length === 0 ? (
        <p>No appointments found.</p>
      ) : (
        <div className="form-card">
          <table>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Date</th>
                <th>Time</th>
                <th>Reason</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => (
                <tr key={appt._id}>
                  <td>{appt.patient?.fullName || appt.patientName || "Unknown"}</td>
                  <td>{appt.appointmentDate}</td>
                  <td>{appt.appointmentTime}</td>
                  <td>{appt.reason || "—"}</td>
                    <td>
                    <span
                      style={{
                        textTransform: "lowercase",
                        fontWeight: "bold",
                      }}
                    >
                      {appt.status || "Booked"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

export default DoctorAppointments;