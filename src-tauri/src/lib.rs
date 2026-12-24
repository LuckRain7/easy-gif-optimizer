/// Decodes a percent-encoded UTF-8 string (as produced by `encodeURIComponent`).
fn percent_decode(input: &str) -> Result<String, String> {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' {
            if i + 2 >= bytes.len() {
                return Err("invalid percent encoding".into());
            }
            let hi = (bytes[i + 1] as char)
                .to_digit(16)
                .ok_or("invalid percent encoding")?;
            let lo = (bytes[i + 2] as char)
                .to_digit(16)
                .ok_or("invalid percent encoding")?;
            out.push((hi * 16 + lo) as u8);
            i += 3;
        } else {
            out.push(bytes[i]);
            i += 1;
        }
    }
    String::from_utf8(out).map_err(|e| e.to_string())
}

/// Writes optimized GIF bytes from a raw IPC payload to the path chosen in the
/// native save dialog. The path travels in the `x-save-path` header so the
/// file content can be sent as raw bytes instead of a JSON number array.
#[tauri::command]
async fn save_file(request: tauri::ipc::Request<'_>) -> Result<(), String> {
    let encoded_path = request
        .headers()
        .get("x-save-path")
        .and_then(|value| value.to_str().ok())
        .ok_or_else(|| "missing x-save-path header".to_string())?;
    let path = percent_decode(encoded_path)?;

    let tauri::ipc::InvokeBody::Raw(data) = request.body() else {
        return Err("expected a raw body".into());
    };
    let data = data.clone();

    tauri::async_runtime::spawn_blocking(move || std::fs::write(&path, &data))
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![save_file])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
