#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    sport_complex_pro_rust_api::run_local_server().await
}
