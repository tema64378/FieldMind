use mysql::{
    prelude::Queryable,
    Conn as MyConn, OptsBuilder, Params as MyParams, Row as MyRow, Value as MyValue,
};
use std::{
    cell::{Cell, RefCell},
    error::Error as StdError,
    env, fs,
    fmt,
    path::Path,
};

#[derive(Debug)]
pub enum Error {
    SqliteFailure((), Option<String>),
    QueryReturnedNoRows,
}

pub type Result<T> = std::result::Result<T, Error>;

impl fmt::Display for Error {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::SqliteFailure(_, Some(message)) => write!(f, "{message}"),
            Self::SqliteFailure(_, None) => write!(f, "Database error"),
            Self::QueryReturnedNoRows => write!(f, "Query returned no rows"),
        }
    }
}

impl StdError for Error {}

impl From<mysql::Error> for Error {
    fn from(value: mysql::Error) -> Self {
        Self::SqliteFailure((), Some(value.to_string()))
    }
}

pub mod types {
    #[derive(Clone, Debug)]
    #[allow(dead_code)]
    pub enum ValueRef {
        Null,
        Integer(i64),
        Real(f64),
        Text(Vec<u8>),
        Blob(Vec<u8>),
    }
}

pub trait OptionalExtension<T> {
    fn optional(self) -> Result<Option<T>>;
}

impl<T> OptionalExtension<T> for Result<T> {
    fn optional(self) -> Result<Option<T>> {
        match self {
            Ok(value) => Ok(Some(value)),
            Err(Error::QueryReturnedNoRows) => Ok(None),
            Err(err) => Err(err),
        }
    }
}

pub trait ToSql {
    fn to_mysql_value(&self) -> MyValue;
}

impl<T: ToSql + ?Sized> ToSql for &T {
    fn to_mysql_value(&self) -> MyValue {
        (*self).to_mysql_value()
    }
}

impl ToSql for String {
    fn to_mysql_value(&self) -> MyValue {
        MyValue::Bytes(self.clone().into_bytes())
    }
}

impl ToSql for str {
    fn to_mysql_value(&self) -> MyValue {
        MyValue::Bytes(self.as_bytes().to_vec())
    }
}

impl ToSql for i64 {
    fn to_mysql_value(&self) -> MyValue {
        MyValue::Int(*self)
    }
}

impl ToSql for i32 {
    fn to_mysql_value(&self) -> MyValue {
        MyValue::Int(*self as i64)
    }
}

impl ToSql for usize {
    fn to_mysql_value(&self) -> MyValue {
        MyValue::UInt(*self as u64)
    }
}

impl ToSql for u64 {
    fn to_mysql_value(&self) -> MyValue {
        MyValue::UInt(*self)
    }
}

impl ToSql for f64 {
    fn to_mysql_value(&self) -> MyValue {
        MyValue::Double(*self)
    }
}

impl ToSql for bool {
    fn to_mysql_value(&self) -> MyValue {
        MyValue::Int(if *self { 1 } else { 0 })
    }
}

impl ToSql for Option<String> {
    fn to_mysql_value(&self) -> MyValue {
        self.as_ref()
            .map_or(MyValue::NULL, |value| MyValue::Bytes(value.clone().into_bytes()))
    }
}

impl ToSql for Option<&str> {
    fn to_mysql_value(&self) -> MyValue {
        self.map_or(MyValue::NULL, |value| MyValue::Bytes(value.as_bytes().to_vec()))
    }
}

impl ToSql for Option<i64> {
    fn to_mysql_value(&self) -> MyValue {
        self.map_or(MyValue::NULL, MyValue::Int)
    }
}

impl ToSql for Option<f64> {
    fn to_mysql_value(&self) -> MyValue {
        self.map_or(MyValue::NULL, MyValue::Double)
    }
}

pub fn to_mysql_value<T: ToSql + ?Sized>(value: &T) -> MyValue {
    value.to_mysql_value()
}

#[macro_export]
macro_rules! params {
    [$($value:expr),* $(,)?] => {
        vec![$($crate::rusqlite::to_mysql_value(&$value)),*]
    };
}

pub trait IntoParams {
    fn into_params(self) -> Vec<MyValue>;
}

impl IntoParams for Vec<MyValue> {
    fn into_params(self) -> Vec<MyValue> {
        self
    }
}

impl IntoParams for [(); 0] {
    fn into_params(self) -> Vec<MyValue> {
        Vec::new()
    }
}

impl IntoParams for &[&dyn ToSql] {
    fn into_params(self) -> Vec<MyValue> {
        self.iter().map(|value| value.to_mysql_value()).collect()
    }
}

#[derive(Debug)]
pub struct Connection {
    inner: RefCell<MyConn>,
    last_insert_id: Cell<u64>,
}

#[derive(Debug, Clone)]
pub struct Row {
    inner: MyRow,
}

pub struct Rows {
    iter: std::vec::IntoIter<Row>,
}

pub struct Statement<'a> {
    conn: &'a Connection,
    sql: String,
}

pub trait RowIndex {
    fn into_index(self) -> usize;
}

impl RowIndex for usize {
    fn into_index(self) -> usize {
        self
    }
}

impl RowIndex for i32 {
    fn into_index(self) -> usize {
        self as usize
    }
}

impl Connection {
    pub fn open(_path: String) -> Result<Self> {
        let env_file = Path::new(".env.mysql");
        if env_file.exists() {
            let _ = load_env_file(env_file);
        }

        let host = env::var("MYSQL_HOST").unwrap_or_else(|_| "127.0.0.1".to_string());
        let port = env::var("MYSQL_PORT")
            .ok()
            .and_then(|value| value.parse::<u16>().ok())
            .unwrap_or(3306);
        let socket = env::var("MYSQL_SOCKET").ok().filter(|value| !value.trim().is_empty());
        let user = env::var("MYSQL_APP_USER")
            .or_else(|_| env::var("MYSQL_USER"))
            .unwrap_or_else(|_| "sport_user".to_string());
        let password = env::var("MYSQL_APP_PASSWORD")
            .or_else(|_| env::var("MYSQL_PASSWORD"))
            .unwrap_or_else(|_| "SportPass_2026!".to_string());
        let db_name = env::var("MYSQL_DB").unwrap_or_else(|_| "sport_complex_pro".to_string());

        let mut builder = OptsBuilder::default()
            .user(Some(user))
            .pass(Some(password))
            .db_name(Some(db_name));

        if let Some(socket_path) = socket {
            builder = builder.socket(Some(socket_path));
        } else {
            builder = builder
                .ip_or_hostname(Some(host))
                .tcp_port(port);
        }

        let conn = MyConn::new(builder).map_err(Error::from)?;
        let mut conn = conn;
        conn.query_drop("SET autocommit = 1").map_err(Error::from)?;

        Ok(Self {
            inner: RefCell::new(conn),
            last_insert_id: Cell::new(0),
        })
    }

    pub fn execute<P: IntoParams>(&self, sql: &str, params: P) -> Result<usize> {
        let sql = normalize_sql(sql);
        let mut conn = self.inner.borrow_mut();
        conn.exec_drop(sql, MyParams::Positional(params.into_params()))
            .map_err(Error::from)?;
        self.last_insert_id.set(conn.last_insert_id());
        conn.query_drop("COMMIT").map_err(Error::from)?;
        Ok(conn.affected_rows() as usize)
    }

    pub fn query_row<P, F, T>(&self, sql: &str, params: P, mapper: F) -> Result<T>
    where
        P: IntoParams,
        F: FnOnce(&Row) -> Result<T>,
    {
        let sql = normalize_sql(sql);
        let mut conn = self.inner.borrow_mut();
        let row: Option<MyRow> = conn
            .exec_first(sql, MyParams::Positional(params.into_params()))
            .map_err(Error::from)?;
        let row = row.ok_or(Error::QueryReturnedNoRows)?;
        mapper(&Row { inner: row })
    }

    pub fn prepare(&self, sql: &str) -> Result<Statement<'_>> {
        Ok(Statement {
            conn: self,
            sql: normalize_sql(sql).to_string(),
        })
    }

    pub fn execute_batch(&self, sql: &str) -> Result<()> {
        let mut conn = self.inner.borrow_mut();
        for statement in split_sql_statements(sql) {
            if is_skippable_statement(statement) {
                continue;
            }
            conn.query_drop(statement).map_err(Error::from)?;
        }
        conn.query_drop("COMMIT").map_err(Error::from)?;
        Ok(())
    }

    pub fn last_insert_rowid(&self) -> i64 {
        self.last_insert_id.get() as i64
    }

    pub fn exec_rows<P: IntoParams>(&self, sql: &str, params: P) -> Result<Vec<Row>> {
        let sql = normalize_sql(sql);
        let mut conn = self.inner.borrow_mut();
        let rows: Vec<MyRow> = conn
            .exec(sql, MyParams::Positional(params.into_params()))
            .map_err(Error::from)?;
        Ok(rows.into_iter().map(|inner| Row { inner }).collect())
    }
}

impl<'a> Statement<'a> {
    pub fn query_row<P, F, T>(&mut self, params: P, mapper: F) -> Result<T>
    where
        P: IntoParams,
        F: FnOnce(&Row) -> Result<T>,
    {
        self.conn.query_row(&self.sql, params, mapper)
    }

    pub fn query<P: IntoParams>(&mut self, params: P) -> Result<Rows> {
        let rows = self.conn.exec_rows(&self.sql, params)?;
        Ok(Rows {
            iter: rows.into_iter(),
        })
    }

    #[allow(dead_code)]
    pub fn query_map<P, F, T>(&mut self, params: P, mut mapper: F) -> Result<std::vec::IntoIter<Result<T>>>
    where
        P: IntoParams,
        F: FnMut(&Row) -> Result<T>,
    {
        let rows = self.conn.exec_rows(&self.sql, params)?;
        let mapped = rows
            .into_iter()
            .map(|row| mapper(&row))
            .collect::<Vec<_>>();
        Ok(mapped.into_iter())
    }
}

impl Rows {
    pub fn next(&mut self) -> Result<Option<Row>> {
        Ok(self.iter.next())
    }
}

impl Row {
    pub fn get<I, T>(&self, idx: I) -> Result<T>
    where
        I: RowIndex,
        T: FromValueCompat,
    {
        let index = idx.into_index();
        let value = self
            .inner
            .as_ref(index)
            .cloned()
            .ok_or_else(|| Error::SqliteFailure((), Some(format!("Column {} missing", index))))?;
        T::from_value(value)
    }

    pub fn get_ref(&self, idx: usize) -> Result<types::ValueRef> {
        let value = self
            .inner
            .as_ref(idx)
            .cloned()
            .ok_or_else(|| Error::SqliteFailure((), Some(format!("Column {} missing", idx))))?;
        Ok(match value {
            MyValue::NULL => types::ValueRef::Null,
            MyValue::Int(v) => types::ValueRef::Integer(v),
            MyValue::UInt(v) => types::ValueRef::Integer(v as i64),
            MyValue::Float(v) => types::ValueRef::Real(v as f64),
            MyValue::Double(v) => types::ValueRef::Real(v),
            MyValue::Bytes(bytes) => types::ValueRef::Text(bytes),
            MyValue::Date(year, month, day, hour, minute, second, micro) => {
                let rendered = format!(
                    "{:04}-{:02}-{:02} {:02}:{:02}:{:02}.{:06}",
                    year, month, day, hour, minute, second, micro
                );
                types::ValueRef::Text(rendered.into_bytes())
            }
            MyValue::Time(_, days, hours, minutes, seconds, micro) => {
                let rendered = format!(
                    "{} {:02}:{:02}:{:02}.{:06}",
                    days, hours, minutes, seconds, micro
                );
                types::ValueRef::Text(rendered.into_bytes())
            }
        })
    }

    pub fn column_names(&self) -> Vec<String> {
        self.inner
            .columns_ref()
            .iter()
            .map(|column| column.name_str().to_string())
            .collect()
    }
}

pub trait FromValueCompat: Sized {
    fn from_value(value: MyValue) -> Result<Self>;
}

impl FromValueCompat for String {
    fn from_value(value: MyValue) -> Result<Self> {
        Ok(value_to_string(value).unwrap_or_default())
    }
}

impl FromValueCompat for Option<String> {
    fn from_value(value: MyValue) -> Result<Self> {
        Ok(match value {
            MyValue::NULL => None,
            other => Some(value_to_string(other).unwrap_or_default()),
        })
    }
}

impl FromValueCompat for i64 {
    fn from_value(value: MyValue) -> Result<Self> {
        match value {
            MyValue::Int(v) => Ok(v),
            MyValue::UInt(v) => Ok(v as i64),
            MyValue::Float(v) => Ok(v as i64),
            MyValue::Double(v) => Ok(v as i64),
            MyValue::Bytes(bytes) => String::from_utf8_lossy(&bytes)
                .parse::<i64>()
                .map_err(|e| Error::SqliteFailure((), Some(e.to_string()))),
            MyValue::NULL => Ok(0),
            other => Err(Error::SqliteFailure((), Some(format!("Unsupported integer value: {:?}", other)))),
        }
    }
}

impl FromValueCompat for Option<i64> {
    fn from_value(value: MyValue) -> Result<Self> {
        match value {
            MyValue::NULL => Ok(None),
            other => Ok(Some(i64::from_value(other)?)),
        }
    }
}

impl FromValueCompat for f64 {
    fn from_value(value: MyValue) -> Result<Self> {
        match value {
            MyValue::Int(v) => Ok(v as f64),
            MyValue::UInt(v) => Ok(v as f64),
            MyValue::Float(v) => Ok(v as f64),
            MyValue::Double(v) => Ok(v),
            MyValue::Bytes(bytes) => String::from_utf8_lossy(&bytes)
                .parse::<f64>()
                .map_err(|e| Error::SqliteFailure((), Some(e.to_string()))),
            MyValue::NULL => Ok(0.0),
            other => Err(Error::SqliteFailure((), Some(format!("Unsupported float value: {:?}", other)))),
        }
    }
}

impl FromValueCompat for Option<f64> {
    fn from_value(value: MyValue) -> Result<Self> {
        match value {
            MyValue::NULL => Ok(None),
            other => Ok(Some(f64::from_value(other)?)),
        }
    }
}

fn value_to_string(value: MyValue) -> Option<String> {
    match value {
        MyValue::NULL => None,
        MyValue::Int(v) => Some(v.to_string()),
        MyValue::UInt(v) => Some(v.to_string()),
        MyValue::Float(v) => Some(v.to_string()),
        MyValue::Double(v) => Some(v.to_string()),
        MyValue::Bytes(bytes) => Some(String::from_utf8_lossy(&bytes).to_string()),
        MyValue::Date(year, month, day, hour, minute, second, _) => Some(format!(
            "{:04}-{:02}-{:02} {:02}:{:02}:{:02}",
            year, month, day, hour, minute, second
        )),
        MyValue::Time(_, days, hours, minutes, seconds, _) => Some(format!(
            "{} {:02}:{:02}:{:02}",
            days, hours, minutes, seconds
        )),
    }
}

fn load_env_file(path: &Path) -> std::io::Result<()> {
    let content = fs::read_to_string(path)?;
    for line in content.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        if let Some((key, value)) = trimmed.split_once('=') {
            if env::var_os(key).is_none() {
                env::set_var(key.trim(), value.trim());
            }
        }
    }
    Ok(())
}

fn normalize_sql(sql: &str) -> String {
    let mut out = String::with_capacity(sql.len());
    let mut chars = sql.chars().peekable();

    while let Some(ch) = chars.next() {
        if ch == '?' {
            let mut had_digits = false;
            while let Some(next) = chars.peek() {
                if next.is_ascii_digit() {
                    had_digits = true;
                    chars.next();
                } else {
                    break;
                }
            }
            if had_digits {
                out.push('?');
                continue;
            }
        }
        out.push(ch);
    }

    out
}

fn split_sql_statements(sql: &str) -> Vec<&str> {
    sql.split(';')
        .map(str::trim)
        .filter(|statement| !statement.is_empty())
        .collect()
}

fn is_skippable_statement(statement: &str) -> bool {
    let lowered = statement.trim().to_lowercase();
    lowered.starts_with("pragma ")
        || lowered.starts_with("vacuum ")
        || lowered.starts_with("create trigger ")
        || lowered.starts_with("drop trigger ")
}
