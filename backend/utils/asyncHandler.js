// Express 4 does not catch errors from async routes, so wrap them
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
