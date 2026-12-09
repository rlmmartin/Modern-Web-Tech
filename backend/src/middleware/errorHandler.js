const errorHandler = (err, req, res, next) => {
  console.error("Error:", err.message);

  // changed by raymond again dec 09
  // provide consistent JSON error responses across the API
  const statusCode = err.statusCode || err.status || 500;

  res.status(statusCode).json({
    success: false,
    message:
      err instanceof SyntaxError && err.status === 400
        ? "Malformed JSON request"
        : err.message || "Internal Server Error",
    path: req.originalUrl,
  });
};

export default errorHandler;
