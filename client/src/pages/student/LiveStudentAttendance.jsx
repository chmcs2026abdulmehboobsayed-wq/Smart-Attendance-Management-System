import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
    Camera,
    CameraOff,
    CheckCircle2,
    RefreshCw,
    ScanLine,
    ShieldCheck,
    XCircle,
} from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";

import API from "../../services/api";

export default function LiveStudentAttendance() {
    const scannerRef = useRef(null);
    const processingRef = useRef(false);
    const mountedRef = useRef(true);

    const [cameras, setCameras] = useState([]);
    const [selectedCamera, setSelectedCamera] = useState("");
    const [scannerRunning, setScannerRunning] = useState(false);
    const [cameraLoading, setCameraLoading] = useState(false);
    const [processing, setProcessing] = useState(false);

    const [attendanceResult, setAttendanceResult] = useState(null);
    const [cameraError, setCameraError] = useState("");

    // -----------------------------------------
    // STOP CAMERA SAFELY
    // -----------------------------------------

    const stopScanner = useCallback(async () => {
        const scanner = scannerRef.current;

        if (!scanner) {
            if (mountedRef.current) {
                setScannerRunning(false);
            }
            return;
        }

        try {
            if (scanner.isScanning) {
                await scanner.stop();
            }
        } catch (error) {
            console.error("Scanner stop error:", error);
        }

        try {
            scanner.clear();
        } catch (error) {
            console.error("Scanner cleanup error:", error);
        }

        scannerRef.current = null;

        if (mountedRef.current) {
            setScannerRunning(false);
        }
    }, []);

    // -----------------------------------------
    // LOAD AVAILABLE CAMERAS
    // -----------------------------------------

    const loadCameras = useCallback(async () => {
        try {
            setCameraLoading(true);
            setCameraError("");

            if (!window.isSecureContext) {
                throw new Error(
                    "Camera requires HTTPS or localhost. Open this page using a secure connection."
                );
            }

            if (!navigator.mediaDevices?.getUserMedia) {
                throw new Error(
                    "Camera access is not supported by this browser."
                );
            }

            const devices = await Html5Qrcode.getCameras();

            if (!devices || devices.length === 0) {
                throw new Error("No camera detected on this device.");
            }

            if (!mountedRef.current) return;

            setCameras(devices);

            setSelectedCamera((current) => {
                if (current && devices.some((camera) => camera.id === current)) {
                    return current;
                }

                return devices[0].id;
            });

        } catch (error) {
            console.error("Camera loading error:", error);

            if (mountedRef.current) {
                const message =
                    error.message ||
                    "Unable to access camera. Please check browser permissions.";

                setCameraError(message);
                toast.error(message);
            }
        } finally {
            if (mountedRef.current) {
                setCameraLoading(false);
            }
        }
    }, []);

    // -----------------------------------------
    // MARK ATTENDANCE USING QR
    // -----------------------------------------

    const handleQRCode = useCallback(async (decodedText) => {
        if (processingRef.current) return;

        processingRef.current = true;
        setProcessing(true);
        setAttendanceResult(null);

        try {
            const token = decodedText.trim();

            // Backend expects a 64-character hexadecimal token.
            if (!/^[a-f0-9]{64}$/i.test(token)) {
                toast.error("Invalid attendance QR code.");
                return;
            }

            // Stop scanning while the request is processed.
            await stopScanner();

            // Correct backend endpoint and payload.
            const response = await API.post(
                "/attendance/qr/scan",
                {
                    token,
                }
            );

            const result = {
                success: true,
                message:
                    response.data?.message ||
                    "Attendance marked successfully!",
                attendance: response.data?.attendance || null,
            };

            if (mountedRef.current) {
                setAttendanceResult(result);
                toast.success(result.message);
            }

        } catch (error) {
            console.error("QR attendance error:", error);

            const status = error.response?.status;
            const message = error.response?.data?.message;

            let errorMessage =
                message || "Unable to mark attendance.";

            if (status === 400) {
                errorMessage =
                    message ||
                    "QR code is invalid or expired. Scan the latest QR.";
            } else if (status === 403) {
                errorMessage =
                    message ||
                    "You are not enrolled in this class.";
            } else if (status === 409) {
                errorMessage =
                    message ||
                    "Your attendance is already marked.";
            } else if (status === 401) {
                errorMessage = "Please login again.";
            }

            if (mountedRef.current) {
                setAttendanceResult({
                    success: false,
                    message: errorMessage,
                });

                toast.error(errorMessage);
            }

        } finally {
            processingRef.current = false;

            if (mountedRef.current) {
                setProcessing(false);
            }
        }
    }, [stopScanner]);

    // -----------------------------------------
    // START CAMERA SCANNER
    // -----------------------------------------

    const startScanner = useCallback(async () => {
        if (scannerRunning || processingRef.current) return;

        try {
            setCameraError("");
            setAttendanceResult(null);
            setCameraLoading(true);

            if (!window.isSecureContext) {
                throw new Error(
                    "Camera requires HTTPS or localhost."
                );
            }

            if (!selectedCamera) {
                await loadCameras();

                toast.error(
                    "Select an available camera and try again."
                );

                return;
            }

            const scanner = new Html5Qrcode(
                "student-qr-reader"
            );

            scannerRef.current = scanner;

            await scanner.start(
                selectedCamera,
                {
                    fps: 10,
                    qrbox: {
                        width: 240,
                        height: 240,
                    },
                    aspectRatio: 1,
                },
                async (decodedText) => {
                    await handleQRCode(decodedText);
                },
                () => {
                    // Ignore normal frame-by-frame scan failures.
                }
            );

            if (mountedRef.current) {
                setScannerRunning(true);
            }

        } catch (error) {
            console.error("Camera scanner error:", error);

            if (scannerRef.current) {
                await stopScanner();
            }

            let message =
                error.message ||
                "Unable to start camera scanner.";

            if (
                error.name === "NotAllowedError" ||
                error.message?.toLowerCase().includes("permission")
            ) {
                message =
                    "Camera permission denied. Allow camera access in your browser settings.";
            } else if (
                error.name === "NotFoundError"
            ) {
                message = "No camera found on this device.";
            } else if (
                error.name === "NotReadableError"
            ) {
                message =
                    "Camera is being used by another application. Close it and try again.";
            }

            if (mountedRef.current) {
                setCameraError(message);
                toast.error(message);
            }

        } finally {
            if (mountedRef.current) {
                setCameraLoading(false);
            }
        }
    }, [
        scannerRunning,
        selectedCamera,
        loadCameras,
        handleQRCode,
        stopScanner,
    ]);

    // -----------------------------------------
    // INITIALIZE
    // -----------------------------------------

    useEffect(() => {
        mountedRef.current = true;

        loadCameras();

        return () => {
            mountedRef.current = false;

            const scanner = scannerRef.current;

            if (scanner) {
                if (scanner.isScanning) {
                    scanner.stop()
                        .then(() => scanner.clear())
                        .catch((error) => {
                            console.error(
                                "Scanner cleanup error:",
                                error
                            );
                        });
                } else {
                    try {
                        scanner.clear();
                    } catch (error) {
                        console.error(error);
                    }
                }

                scannerRef.current = null;
            }
        };
    }, [loadCameras]);

    // -----------------------------------------
    // SWITCH CAMERA
    // -----------------------------------------

    const handleCameraChange = async (event) => {
        const cameraId = event.target.value;

        await stopScanner();

        setSelectedCamera(cameraId);
        setAttendanceResult(null);
    };

    // -----------------------------------------
    // RETRY SCANNING
    // -----------------------------------------

    const retryScanner = async () => {
        setAttendanceResult(null);
        setCameraError("");

        await stopScanner();
        await loadCameras();
    };

    // -----------------------------------------
    // UI
    // -----------------------------------------

    return (
        <div className="page-container">

            {/* PAGE HEADER */}

            <div className="page-header">
                <div>
                    <span className="page-eyebrow">
                        STUDENT ATTENDANCE
                    </span>

                    <h1>Live Attendance Scanner</h1>

                    <p>
                        Scan your teacher's active QR code
                        to mark your attendance.
                    </p>
                </div>

                <div className="entity-icon">
                    <ScanLine size={28} />
                </div>
            </div>

            {/* SCANNER CARD */}

            <div className="content-card">

                <div className="card-toolbar">
                    <div>
                        <h2>
                            <Camera
                                size={19}
                                style={{
                                    display: "inline",
                                    marginRight: 8,
                                    verticalAlign: "middle",
                                }}
                            />
                            QR Code Scanner
                        </h2>

                        <p>
                            Position the attendance QR code
                            inside the scanning frame.
                        </p>
                    </div>

                    <span
                        className={`status-badge ${
                            scannerRunning ? "active" : ""
                        }`}
                    >
                        {scannerRunning
                            ? "CAMERA ACTIVE"
                            : "CAMERA OFF"}
                    </span>
                </div>

                {/* CAMERA SELECT */}

                <div
                    className="form-group"
                    style={{
                        maxWidth: 450,
                        margin: "20px auto",
                    }}
                >
                    <label>Select Camera</label>

                    <select
                        value={selectedCamera}
                        onChange={handleCameraChange}
                        disabled={
                            cameraLoading ||
                            scannerRunning ||
                            cameras.length === 0
                        }
                    >
                        {cameras.length === 0 && (
                            <option value="">
                                No camera available
                            </option>
                        )}

                        {cameras.map((camera, index) => (
                            <option
                                key={camera.id}
                                value={camera.id}
                            >
                                {camera.label ||
                                    `Camera ${index + 1}`}
                            </option>
                        ))}
                    </select>
                </div>

                {/* CAMERA VIEW */}

                <div
                    style={{
                        width: "100%",
                        maxWidth: 500,
                        margin: "0 auto",
                        overflow: "hidden",
                        borderRadius: 16,
                        background: "#111827",
                        minHeight: 300,
                    }}
                >
                    <div
                        id="student-qr-reader"
                        style={{
                            width: "100%",
                        }}
                    />
                </div>

                {/* CAMERA ERROR */}

                {cameraError && (
                    <div
                        style={{
                            marginTop: 18,
                            padding: 14,
                            borderRadius: 10,
                            background: "#fef2f2",
                            color: "#b91c1c",
                            display: "flex",
                            gap: 10,
                            alignItems: "center",
                        }}
                    >
                        <XCircle size={20} />

                        <span>{cameraError}</span>
                    </div>
                )}

                {/* CAMERA CONTROLS */}

                <div
                    style={{
                        display: "flex",
                        justifyContent: "center",
                        flexWrap: "wrap",
                        gap: 12,
                        marginTop: 22,
                    }}
                >
                    {!scannerRunning ? (
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={startScanner}
                            disabled={
                                cameraLoading ||
                                processing ||
                                cameras.length === 0
                            }
                        >
                            <Camera size={17} />

                            {cameraLoading
                                ? "Starting Camera..."
                                : "Start Scanner"}
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={stopScanner}
                        >
                            <CameraOff size={17} />
                            Stop Camera
                        </button>
                    )}

                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={retryScanner}
                        disabled={cameraLoading || processing}
                    >
                        <RefreshCw size={16} />
                        Refresh Camera
                    </button>
                </div>

                {processing && (
                    <p
                        style={{
                            textAlign: "center",
                            marginTop: 18,
                        }}
                    >
                        Verifying QR code and marking attendance...
                    </p>
                )}
            </div>

            {/* ATTENDANCE RESULT */}

            {attendanceResult && (
                <div
                    className="content-card"
                    style={{
                        marginTop: 20,
                        borderLeft: attendanceResult.success
                            ? "4px solid #16a34a"
                            : "4px solid #dc2626",
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 14,
                        }}
                    >
                        {attendanceResult.success ? (
                            <CheckCircle2
                                size={36}
                                color="#16a34a"
                            />
                        ) : (
                            <XCircle
                                size={36}
                                color="#dc2626"
                            />
                        )}

                        <div>
                            <h2>
                                {attendanceResult.success
                                    ? "Attendance Confirmed"
                                    : "Attendance Not Marked"}
                            </h2>

                            <p>
                                {attendanceResult.message}
                            </p>
                        </div>
                    </div>

                    {attendanceResult.success && (
                        <div
                            style={{
                                marginTop: 18,
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                color: "#16a34a",
                            }}
                        >
                            <ShieldCheck size={19} />

                            <strong>
                                Your attendance has been recorded.
                            </strong>
                        </div>
                    )}

                    <div
                        style={{
                            marginTop: 20,
                        }}
                    >
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={retryScanner}
                        >
                            <RefreshCw size={16} />
                            Scan Again
                        </button>
                    </div>
                </div>
            )}

            {/* INSTRUCTIONS */}

            <div
                className="content-card"
                style={{
                    marginTop: 20,
                }}
            >
                <h2>Important Instructions</h2>

                <ul
                    style={{
                        paddingLeft: 22,
                        lineHeight: 2,
                    }}
                >
                    <li>
                        Allow camera permission when your browser asks.
                    </li>

                    <li>
                        Scan the latest QR code displayed by your teacher.
                    </li>

                    <li>
                        QR codes expire after 25 seconds.
                    </li>

                    <li>
                        Your attendance can only be marked once per session.
                    </li>

                    <li>
                        You must be enrolled in the class.
                    </li>

                    <li>
                        Use HTTPS or localhost for camera access.
                    </li>
                </ul>
            </div>

        </div>
    );
}