import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API_URL from "../api";

function DoctorDashboard() {
  const navigate = useNavigate();

  const [doctor] = useState(() => {
    const token = localStorage.getItem("doctorToken");
    const storedDoctor = localStorage.getItem("doctor");

    if (!token || !storedDoctor) {
      return null;
    }

    try {
      return JSON.parse(storedDoctor);
    } catch (error) {
      console.error("Unable to read doctor information:", error);
      return null;
    }
  });

  useEffect(() => {
    if (!doctor) {
      localStorage.removeItem("doctor");
      localStorage.removeItem("doctorToken");
      navigate("/doctor-login");
    }
  }, [doctor, navigate]);

  const doctorId = doctor?.id;

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("doctorToken")}`,
  });

  const [activeView, setActiveView] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [apptLoading, setApptLoading] = useState(false);
  const [apptError, setApptError] = useState("");

  const [patients, setPatients] = useState([]);
  const [patLoading, setPatLoading] = useState(false);
  const [patError, setPatError] = useState("");

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientDetails, setPatientDetails] = useState(null);
  const [patientRecords, setPatientRecords] = useState([]);
  const [patientHistory, setPatientHistory] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  function computeAge(dateOfBirth) {
    if (!dateOfBirth) return "—";
    const birth = new Date(dateOfBirth);
    if (isNaN(birth.getTime())) return "—";
    return Math.floor((Date.now() - birth.getTime()) / 3.15576e10);
  }

  async function fetchDoctorAppointments() {
    if (!doctorId) return;
    setApptLoading(true);
    setApptError("");
    try {
      const response = await fetch(
        `${API_URL}/appointments/doctor/${doctorId}`,
        { headers: authHeaders() }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to load appointments.");
      }
      setAppointments(Array.isArray(data) ? data : []);
    } catch (err) {
      setApptError(err.message || "Unable to load appointments. Make sure the backend is running.");
    } finally {
      setApptLoading(false);
    }
  }

  async function updateAppointmentStatus(appointmentId, newStatus) {
    if (!doctorId) return;
    try {
      const response = await fetch(
        `${API_URL}/appointments/${appointmentId}/${newStatus}`,
        {
          method: "PATCH",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || `Failed to ${newStatus} appointment.`);
      }
      alert(data.message || `Appointment ${newStatus.toLowerCase()}d successfully.`);
      fetchDoctorAppointments();
    } catch (err) {
      alert(err.message || `Unable to ${newStatus.toLowerCase()} appointment.`);
    }
  }

  async function fetchDoctorsPatients() {
    setPatLoading(true);
    setPatError("");
    try {
      const response = await fetch(`${API_URL}/medical-records/patients`, {
        headers: authHeaders(),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to load patients.");
      }
      setPatients(Array.isArray(data) ? data : []);
    } catch (err) {
      setPatError(err.message || "Unable to load patients. Make sure the backend is running.");
    } finally {
      setPatLoading(false);
    }
  }

  async function fetchPatientDetails(patientId) {
    setDetailLoading(true);
    setDetailError("");
    try {
      const [profileRes, recordsRes, historyRes] = await Promise.all([
        fetch(`${API_URL}/doctors/patients/${patientId}`, { headers: authHeaders() }),
        fetch(`${API_URL}/doctors/patients/${patientId}/medical-records`, { headers: authHeaders() }),
        fetch(`${API_URL}/doctors/patients/${patientId}/appointments`, { headers: authHeaders() }),
      ]);

      const profileData = await profileRes.json();
      const recordsData = await recordsRes.json();
      const historyData = await historyRes.json();

      if (!profileRes.ok) {
        throw new Error(profileData.message || "Failed to load patient details.");
      }

      setPatientDetails(profileData.patient || null);
      setPatientRecords(Array.isArray(recordsData.records) ? recordsData.records : []);
      setPatientHistory(Array.isArray(historyData.appointments) ? historyData.appointments : []);
    } catch (err) {
      setDetailError(err.message || "Unable to load patient details. Make sure the backend is running.");
    } finally {
      setDetailLoading(false);
    }
  }

  function openPatient(patient) {
    setSelectedPatient(patient);
    fetchPatientDetails(patient._id);
  }

  function closePatientDetails() {
    setSelectedPatient(null);
    setPatientDetails(null);
    setPatientRecords([]);
    setPatientHistory([]);
    setDetailError("");
  }

  function backToDashboard() {
    setActiveView(null);
    setApptError("");
    setPatError("");
    setSelectedPatient(null);
    setPatientDetails(null);
    setPatientRecords([]);
    setPatientHistory([]);
    setDetailError("");
  }

  function handleLogout() {
    localStorage.removeItem("doctorToken");
    localStorage.removeItem("doctor");

    alert("Doctor logged out successfully.");

    navigate("/doctor-login");
  }

  if (!doctor) {
    return (
      <main className="page-container">
        <p>Loading doctor dashboard...</p>
      </main>
    );
  }

  return (
    <main className="page-container doctor-dashboard">
      <section className="doctor-dashboard-header">
        <div>
          <p>Welcome back</p>

          <h1>{doctor.name}</h1>

          <p>
            {doctor.specialization || "Medical Specialist"}
          </p>
        </div>

        <button type="button" onClick={handleLogout}>
          Logout
        </button>
      </section>

      <section className="doctor-profile-summary">
        <h2>Doctor Profile</h2>

        <p>
          <strong>Email:</strong> {doctor.email}
        </p>

        <p>
          <strong>Hospital:</strong>{" "}
          {doctor.hospital || "Not listed"}
        </p>

        <p>
          <strong>Specialization:</strong>{" "}
          {doctor.specialization || "Not listed"}
        </p>

        <p>
          <strong>Role:</strong> {doctor.role}
        </p>
      </section>

      <section className="doctor-dashboard-actions">
        <h2>Quick Actions</h2>

        <div className="dashboard-action-grid">
          <button
            type="button"
            onClick={() => {
              setActiveView("appointments");
              fetchDoctorAppointments();
            }}
          >
            View Appointments
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveView("patients");
              fetchDoctorsPatients();
            }}
          >
            View Patients
          </button>

          <button
            type="button"
            onClick={() => navigate("/add-medical-record")}
          >
            Add Medical Record
          </button>

          <button
            type="button"
            onClick={() => navigate("/add-prescription")}
          >
            Add Prescription
          </button>

          <button
            type="button"
            onClick={() => navigate("/create-bill")}
          >
            Create Bill 🧾
          </button>

          <button
            type="button"
            onClick={() => navigate("/doctor-bills")}
          >
            Patient Bills 💳
          </button>
        </div>
      </section>

      {/* ---------- Appointments section ---------- */}
      {activeView === "appointments" && (
        <section className="form-card" style={{ marginTop: 24 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <h2 style={{ margin: 0 }}>Doctor Appointments</h2>
            <button type="button" className="secondary-btn" onClick={backToDashboard}>
              ← Back to Dashboard
            </button>
          </div>
          {apptLoading && <p>Loading your appointments...</p>}
          {apptError && <p className="error-message" role="alert">{apptError}</p>}
          {!apptLoading && !apptError && appointments.length === 0 && <p>No appointments found.</p>}
          {!apptLoading && !apptError && appointments.length > 0 && (
            <div>
              <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 8 }}>
                <thead>
                  <tr style={{ textAlign: "left", borderBottom: "2px solid var(--border, #ddd)" }}>
                    <th style={{ padding: "8px 4px" }}>Patient</th>
                    <th style={{ padding: "8px 4px" }}>Date</th>
                    <th style={{ padding: "8px 4px" }}>Time</th>
                    <th style={{ padding: "8px 4px" }}>Reason</th>
                    <th style={{ padding: "8px 4px" }}>Status</th>
                    <th style={{ padding: "8px 4px" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((appt) => {
                    const patient = appt.patient && typeof appt.patient === "object" ? appt.patient : {};
                    const statusColor = appt.status === "Approved" ? "var(--success, #2e7d32)" : appt.status === "Rejected" || appt.status === "Cancelled" ? "var(--danger, #c62828)" : "var(--warning, #b26a00)";
                    return (
                      <tr key={appt._id} style={{ borderBottom: "1px solid var(--border, #eee)" }}>
                        <td style={{ padding: "8px 4px" }}>{patient.fullName || appt.patientName || "Unknown"}</td>
                        <td style={{ padding: "8px 4px" }}>{appt.appointmentDate}</td>
                        <td style={{ padding: "8px 4px" }}>{appt.appointmentTime}</td>
                        <td style={{ padding: "8px 4px" }}>{appt.reason || "—"}</td>
                        <td style={{ padding: "8px 4px" }}>
                          <span style={{ textTransform: "lowercase", fontWeight: "bold", color: statusColor }}>{appt.status || "Booked"}</span>
                        </td>
                        <td style={{ padding: "8px 4px" }}>
                          {appt.status === "Booked" ? (
                            <div style={{ display: "flex", gap: 6 }}>
                              <button type="button" onClick={() => updateAppointmentStatus(appt._id, "approve")} style={{ padding: "6px 12px", border: "none", borderRadius: 4, background: "var(--success, #2e7d32)", color: "#fff", cursor: "pointer", fontSize: 12 }}>Approve</button>
                              <button type="button" onClick={() => updateAppointmentStatus(appt._id, "reject")} style={{ padding: "6px 12px", border: "none", borderRadius: 4, background: "var(--danger, #c62828)", color: "#fff", cursor: "pointer", fontSize: 12 }}>Reject</button>
                            </div>
                          ) : (
                            <span style={{ fontSize: 12, color: "#666" }}>—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ---------- Patients section ---------- */}
      {activeView === "patients" && selectedPatient === null && (
        <section className="form-card" style={{ marginTop: 24 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <h2 style={{ margin: 0 }}>My Patients</h2>
            <button type="button" className="secondary-btn" onClick={backToDashboard}>
              ← Back to Dashboard
            </button>
          </div>
          {patLoading && <p>Loading your patients...</p>}
          {patError && <p className="error-message" role="alert">{patError}</p>}
          {!patLoading && !patError && patients.length === 0 && <p>No patients found.</p>}
          {!patLoading && !patError && patients.length > 0 && (
            <div>
              <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 8 }}>
                <thead>
                  <tr style={{ textAlign: "left", borderBottom: "2px solid var(--border, #ddd)" }}>
                    <th style={{ padding: "8px 4px" }}>Patient Name</th>
                    <th style={{ padding: "8px 4px" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((patient) => (
                    <tr key={patient._id} style={{ borderBottom: "1px solid var(--border, #eee)" }}>
                      <td style={{ padding: "8px 4px" }}>{patient.fullName}</td>
                      <td style={{ padding: "8px 4px" }}>
                        <button
                          type="button"
                          onClick={() => openPatient(patient)}
                          style={{
                            padding: "6px 14px",
                            border: "1px solid var(--primary, #1677ff)",
                            borderRadius: 4,
                            background: "transparent",
                            color: "var(--primary, #1677ff)",
                            cursor: "pointer",
                            fontSize: 13,
                          }}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ---------- Patient details panel ---------- */}
      {selectedPatient !== null && (
        <section className="form-card" style={{ marginTop: 24 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <h2 style={{ margin: 0 }}>Patient Details</h2>
            <button type="button" className="secondary-btn" onClick={closePatientDetails}>
              ← Back to Patient List
            </button>
          </div>
          {detailLoading && <p>Loading patient details...</p>}
          {detailError && <p className="error-message" role="alert">{detailError}</p>}
          {!detailLoading && !detailError && patientDetails && (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                <div style={{ padding: 10, border: "1px solid var(--border, #ddd)", borderRadius: 6, background: "#fafafa" }}>
                  <p style={{ margin: "0 0 4px 0", fontSize: 12, color: "#666" }}>Name</p>
                  <p style={{ margin: 0, fontWeight: 600 }}>{patientDetails.fullName}</p>
                </div>
                <div style={{ padding: 10, border: "1px solid var(--border, #ddd)", borderRadius: 6, background: "#fafafa" }}>
                  <p style={{ margin: "0 0 4px 0", fontSize: 12, color: "#666" }}>Age</p>
                  <p style={{ margin: 0, fontWeight: 600 }}>{computeAge(patientDetails.dateOfBirth)}</p>
                </div>
                <div style={{ padding: 10, border: "1px solid var(--border, #ddd)", borderRadius: 6, background: "#fafafa" }}>
                  <p style={{ margin: "0 0 4px 0", fontSize: 12, color: "#666" }}>Gender</p>
                  <p style={{ margin: 0, fontWeight: 600 }}>{patientDetails.gender || "—"}</p>
                </div>
                <div style={{ padding: 10, border: "1px solid var(--border, #ddd)", borderRadius: 6, background: "#fafafa" }}>
                  <p style={{ margin: "0 0 4px 0", fontSize: 12, color: "#666" }}>Phone</p>
                  <p style={{ margin: 0, fontWeight: 600 }}>{patientDetails.phone || "—"}</p>
                </div>
                <div style={{ padding: 10, border: "1px solid var(--border, #ddd)", borderRadius: 6, background: "#fafafa" }}>
                  <p style={{ margin: "0 0 4px 0", fontSize: 12, color: "#666" }}>Email</p>
                  <p style={{ margin: 0, fontWeight: 600 }}>{patientDetails.email || "—"}</p>
                </div>
                <div style={{ padding: 10, border: "1px solid var(--border, #ddd)", borderRadius: 6, background: "#fafafa" }}>
                  <p style={{ margin: "0 0 4px 0", fontSize: 12, color: "#666" }}>Blood Group</p>
                  <p style={{ margin: 0, fontWeight: 600 }}>{patientDetails.bloodGroup || "—"}</p>
                </div>
                <div style={{ padding: 10, border: "1px solid var(--border, #ddd)", borderRadius: 6, background: "#fafafa" }}>
                  <p style={{ margin: "0 0 4px 0", fontSize: 12, color: "#666" }}>Address</p>
                  <p style={{ margin: 0, fontWeight: 600 }}>{patientDetails.address || "—"}</p>
                </div>
              </div>

              <h3 style={{ margin: "20px 0 8px 0", fontSize: 16 }}>Medical Records</h3>
              {patientRecords.length === 0 ? (
                <p>No medical records found.</p>
              ) : (
                <div style={{ border: "1px solid var(--border, #ddd)", borderRadius: 6, overflow: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ textAlign: "left", borderBottom: "2px solid var(--border, #ddd)" }}>
                        <th style={{ padding: "8px 4px" }}>Title</th>
                        <th style={{ padding: "8px 4px" }}>Provider</th>
                        <th style={{ padding: "8px 4px" }}>Date</th>
                        <th style={{ padding: "8px 4px" }}>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {patientRecords.map((record) => (
                        <tr key={record._id} style={{ borderBottom: "1px solid var(--border, #eee)" }}>
                          <td style={{ padding: "8px 4px" }}>{record.title}</td>
                          <td style={{ padding: "8px 4px" }}>{record.provider || "—"}</td>
                          <td style={{ padding: "8px 4px" }}>{record.recordDate ? new Date(record.recordDate).toLocaleDateString() : "—"}</td>
                          <td style={{ padding: "8px 4px" }}>{record.description || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <h3 style={{ margin: "24px 0 8px 0", fontSize: 16 }}>Appointment History</h3>
              {patientHistory.length === 0 ? (
                <p>No appointment history found.</p>
              ) : (
                <div style={{ border: "1px solid var(--border, #ddd)", borderRadius: 6, overflow: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ textAlign: "left", borderBottom: "2px solid var(--border, #ddd)" }}>
                        <th style={{ padding: "8px 4px" }}>Doctor</th>
                        <th style={{ padding: "8px 4px" }}>Specialization</th>
                        <th style={{ padding: "8px 4px" }}>Date</th>
                        <th style={{ padding: "8px 4px" }}>Time</th>
                        <th style={{ padding: "8px 4px" }}>Status</th>
                        <th style={{ padding: "8px 4px" }}>Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {patientHistory.map((appt) => {
                        const doc = appt.doctor && typeof appt.doctor === "object" ? appt.doctor : {};
                        return (
                          <tr key={appt._id} style={{ borderBottom: "1px solid var(--border, #eee)" }}>
                            <td style={{ padding: "8px 4px" }}>{doc.name || "—"}</td>
                            <td style={{ padding: "8px 4px" }}>{doc.specialization || "—"}</td>
                            <td style={{ padding: "8px 4px" }}>{appt.appointmentDate}</td>
                            <td style={{ padding: "8px 4px" }}>{appt.appointmentTime}</td>
                            <td style={{ padding: "8px 4px" }}>{appt.status || "Booked"}</td>
                            <td style={{ padding: "8px 4px" }}>{appt.reason || "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </main>
  );
}

export default DoctorDashboard;
