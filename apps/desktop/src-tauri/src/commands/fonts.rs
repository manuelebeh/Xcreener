/// Family names of the fonts installed on this machine, for the text tool.
#[tauri::command]
pub async fn list_font_families() -> Result<Vec<String>, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let mut database = fontdb::Database::new();
        database.load_system_fonts();
        let mut families: Vec<String> = database
            .faces()
            .filter_map(|face| face.families.first().map(|(name, _)| name.clone()))
            .collect();
        families.sort_by_cached_key(|name| (name.to_lowercase(), name.clone()));
        families.dedup();
        families
    })
    .await
    .map_err(|error| error.to_string())
}
