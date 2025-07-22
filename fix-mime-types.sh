#!/bin/bash

# Quick fix for missing mime.types file

echo "Creating missing /etc/nginx/mime.types file..."

tee /etc/nginx/mime.types > /dev/null <<EOF
types {
    text/html                             html htm shtml;
    text/css                              css;
    text/xml                              xml;
    image/gif                             gif;
    image/jpeg                            jpeg jpg;
    image/png                             png;
    image/svg+xml                         svg svgz;
    image/x-icon                          ico;
    application/javascript                js;
    application/json                      json;
    application/pdf                       pdf;
    application/zip                       zip;
    text/plain                            txt;
    font/woff                             woff;
    font/woff2                            woff2;
    application/font-woff                 woff;
    application/font-woff2                woff2;
}
EOF

echo "Testing nginx configuration..."
nginx -t

if [ $? -eq 0 ]; then
    echo "SUCCESS: nginx configuration is now valid!"
    echo "Starting nginx..."
    systemctl start nginx
    systemctl status nginx --no-pager -l | head -3
else
    echo "ERROR: nginx configuration still has issues"
fi