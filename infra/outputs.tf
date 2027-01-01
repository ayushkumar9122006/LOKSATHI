output "ec2_public_ip" {
  description = "Public IP of the Haq EC2 instance"
  value       = aws_eip.haq.public_ip
}

output "n8n_url" {
  description = "Address Caddy answers on. n8n is reached through its own hostname (see server/README.md)"
  value       = "http://${aws_eip.haq.public_ip}"
}

output "ssh_command" {
  description = "SSH into the server"
  value       = "ssh -i haq-key.pem ubuntu@${aws_eip.haq.public_ip}"
}
