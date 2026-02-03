terraform {
  required_version = ">= 1.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  backend "s3" {
    bucket = "sentinel-terraform-state"
    key    = "production/terraform.tfstate"
    region = "us-east-1"
  }
}

provider "aws" {
  region = var.aws_region
}

# VPC Configuration
resource "aws_vpc" "sentinel_vpc" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name        = "sentinel-vpc"
    Environment = var.environment
  }
}

# ECS Cluster for microservices
resource "aws_ecs_cluster" "sentinel_cluster" {
  name = "sentinel-cluster"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }

  tags = {
    Name        = "sentinel-ecs-cluster"
    Environment = var.environment
  }
}

# RDS PostgreSQL with TimescaleDB
resource "aws_db_instance" "sentinel_db" {
  identifier           = "sentinel-db"
  engine              = "postgres"
  engine_version      = "15.4"
  instance_class      = var.db_instance_class
  allocated_storage   = 100
  storage_encrypted   = true

  db_name  = "sentinel_db"
  username = var.db_username
  password = var.db_password

  vpc_security_group_ids = [aws_security_group.db_sg.id]
  db_subnet_group_name   = aws_db_subnet_group.sentinel_db_subnet.name

  backup_retention_period = 7
  skip_final_snapshot    = false
  final_snapshot_identifier = "sentinel-db-final-snapshot"

  tags = {
    Name        = "sentinel-database"
    Environment = var.environment
  }
}

# MSK (Managed Kafka) for event streaming
resource "aws_msk_cluster" "sentinel_kafka" {
  cluster_name           = "sentinel-kafka"
  kafka_version          = "3.5.1"
  number_of_broker_nodes = 3

  broker_node_group_info {
    instance_type   = "kafka.m5.large"
    client_subnets  = aws_subnet.private[*].id
    security_groups = [aws_security_group.kafka_sg.id]

    storage_info {
      ebs_storage_info {
        volume_size = 100
      }
    }
  }

  tags = {
    Name        = "sentinel-kafka"
    Environment = var.environment
  }
}

# ElastiCache Redis for caching
resource "aws_elasticache_cluster" "sentinel_redis" {
  cluster_id           = "sentinel-redis"
  engine              = "redis"
  node_type           = "cache.t3.micro"
  num_cache_nodes     = 1
  parameter_group_name = "default.redis7"
  engine_version      = "7.0"
  port                = 6379

  tags = {
    Name        = "sentinel-redis"
    Environment = var.environment
  }
}

# S3 bucket for static assets
resource "aws_s3_bucket" "sentinel_assets" {
  bucket = "sentinel-static-assets-${var.environment}"

  tags = {
    Name        = "sentinel-assets"
    Environment = var.environment
  }
}

resource "aws_s3_bucket_versioning" "sentinel_assets_versioning" {
  bucket = aws_s3_bucket.sentinel_assets.id

  versioning_configuration {
    status = "Enabled"
  }
}
