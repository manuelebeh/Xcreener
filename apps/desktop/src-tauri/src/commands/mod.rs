mod capture;
mod classification;
mod entitlement;
mod fonts;
mod image_processing;
mod ocr;
mod overlay_layout;
pub(crate) mod raw_ipc;
mod redaction;

pub use capture::{
    cancel_capture_overlay, cancel_live_capture_command, cancel_region_recording_command,
    capture_fullscreen, capture_native_command, capture_overlay_ready, capture_region,
    capture_scrolling_window_command, capture_window, get_capture_overlay_bounds,
    get_window_at_point_command, hide_capture_overlay, list_monitors_command, list_windows_command,
    open_path_command, pause_region_recording_command, resume_region_recording_command,
    show_capture_overlay, show_live_capture_overlay, start_capture_command,
    start_region_recording_command, stop_region_recording_command, stop_scrolling_capture_command,
};
pub use classification::classify_content_command;
pub use entitlement::verify_entitlement;
pub use fonts::list_font_families;
pub use image_processing::{analyze_content_command, compress_export_bytes_command};
pub use ocr::recognize_text_command;
pub use overlay_layout::get_overlay_webview_layout;
pub use raw_ipc::{
    stash_capture_image, take_capture_image, take_overlay_preview, take_recording_thumbnail,
};
pub use redaction::detect_sensitive_data;
