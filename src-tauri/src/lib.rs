mod commands;
mod domain;
mod error;
mod infrastructure;
mod state;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState::new())
        .invoke_handler(tauri::generate_handler![
            commands::list_recent_workspaces,
            commands::remove_recent_workspace,
            commands::create_workspace,
            commands::open_workspace,
            commands::close_workspace,
            commands::get_current_workspace,
            commands::get_tree,
            commands::create_folder,
            commands::create_document,
            commands::read_document,
            commands::save_document,
            commands::write_recovery_draft,
            commands::rename_node,
            commands::move_node,
            commands::trash_node,
            commands::restore_from_trash,
            commands::purge_trash_item,
            commands::list_trash,
            commands::empty_trash,
            commands::set_favorite,
            commands::list_favorites,
            commands::list_recent_documents,
            commands::search_documents,
            commands::save_tabs,
            commands::load_tabs,
            commands::get_settings,
            commands::save_settings,
            commands::protect_document,
            commands::unlock_document,
            commands::lock_document,
            commands::remove_protection,
            commands::auto_lock_expired,
            commands::import_markdown,
            commands::export_markdown,
            commands::add_attachment,
            commands::save_pasted_image,
            commands::list_attachments,
            commands::add_library_asset,
        ])
        .run(tauri::generate_context!())
        .expect("error while running KepNotions");
}
