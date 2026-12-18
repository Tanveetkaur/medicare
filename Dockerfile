FROM nginx:1.27-alpine

ENV PORT=8080

# Copy Nginx template (nginx:alpine automatically substitutes ${PORT} via envsubst)
COPY nginx.conf.template /etc/nginx/templates/default.conf.template

# Copy static MedCare BI web portal and shared CSV dataset
COPY web/ /usr/share/nginx/html/
COPY data/patients.csv /usr/share/nginx/html/data/patients.csv

EXPOSE 8080
